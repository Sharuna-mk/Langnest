//Loads .env file contents into process.env by default.
require('dotenv').config()

// Fail fast when required settings are missing
const REQUIRED_ENV = ['DBCONNECTIONSTRING', 'JWTKEY', 'PAYMENT_KEY', 'PAYMENT_WEBHOOK']
const missingEnv = REQUIRED_ENV.filter((name) => !process.env[name])
if (missingEnv.length) {
    console.error('Missing required environment variables: ' + missingEnv.join(', '))
    process.exit(1)
}
if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL) {
    console.error('CLIENT_URL must be set in production (comma-separated list of allowed frontend origins)')
    process.exit(1)
}

const express= require('express')
const cors = require('cors');
const helmet = require('helmet')
const mongoose = require('mongoose')
require('./config/db')
const router = require('./router/route');
const paymentController = require('./controllers/paymentController')
const http = require('http')
const { Server } = require('socket.io')
const Chat = require('./models/chatModel')
const socketAuth = require('./middlewares/socketAuth')
const socketManager = require('./config/socketManager')
const { notFound, errorHandler } = require('./middlewares/errorHandler')

// Allowed browser origins (CORS and Socket.IO share this list)
const allowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean)
if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.push('http://localhost:5173', 'http://localhost:5174', 'http://localhost:5180')
}
const corsOptions = {
    origin: (origin, callback) => {
        // no Origin header = same-origin, server-to-server or Stripe webhook
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
        callback(null, false)
    },
    credentials: true
}

//create express application
const langnestServer=express();
const server = http.createServer(langnestServer)

// number of reverse proxies in front of the app (so rate limits and session logs see the real client IP)
const trustProxy = process.env.TRUST_PROXY
if (trustProxy !== undefined && trustProxy !== '') {
    langnestServer.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy === 'true' ? true : trustProxy)
} else if (process.env.NODE_ENV === 'production') {
    langnestServer.set('trust proxy', 1)
}

//middleware
langnestServer.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
langnestServer.use(cors(corsOptions))

// Stripe signs the raw body, so the webhook must be mounted before express.json()
langnestServer.post('/api/payment/webhook', express.raw({ type: 'application/json' }), paymentController.stripeWebHook)

langnestServer.use(express.json({ limit: '1mb' }))

langnestServer.get('/health', (req, res) => {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting']
    const db = states[mongoose.connection.readyState] || 'unknown'
    res.status(db === 'connected' ? 200 : 503).json({ status: db === 'connected' ? 'ok' : 'degraded', db })
})

langnestServer.get('/',(req,res)=>{
    res.send("Welcome to Langnest Server")
})

langnestServer.use(router)
langnestServer.use(notFound)
langnestServer.use(errorHandler)

//listen to PORT

const io = new Server(server, {
    pingTimeout: 60000,
    cors: {
        origin: allowedOrigins,
        credentials: true
    }
})

socketAuth(io)
socketManager.setIO(io)

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);
  const userId = String(socket.user.id)
  socketManager.addUserSocket(userId, socket.id)
  socket.emit('online-users', [...socketManager.onlineUsers.keys()])
  socket.broadcast.emit('user-status', { userId, isOnline: true })

  socket.on("join-chat", async (chatId) => {
    try {
      const isMember = await Chat.exists({ _id: chatId, users: userId })
      if (!isMember) {
        socket.emit('chat-error', { chatId, message: 'You are not a member of this chat' })
        return
      }
      socket.join(String(chatId))
    } catch {
      socket.emit('chat-error', { chatId, message: 'Could not join this chat' })
    }
  });

  socket.on('typing', (chatId) => {
    if (socket.rooms.has(String(chatId))) {
      socket.to(String(chatId)).emit('typing', { chatId: String(chatId), userId })
    }
  })

  socket.on('stop-typing', (chatId) => {
    if (socket.rooms.has(String(chatId))) {
      socket.to(String(chatId)).emit('stop-typing', { chatId: String(chatId), userId })
    }
  })

  socket.on("disconnect", () => {
    socketManager.removeUserSocket(userId, socket.id)
    if (!socketManager.isUserOnline(userId)) {
      socket.broadcast.emit('user-status', { userId, isOnline: false })
    }
    console.log("Socket disconnected:", socket.id);
  });
});


const PORT = process.env.PORT || 3000
 //process.env.PORT changes to PORT changed at deployment time

server.listen(PORT,()=>{
    console.log(`Langnest Server Running on PORT ${PORT}`);
})

// Graceful shutdown (hosts send SIGTERM on deploy/restart)
const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`)
    io.close()
    server.close(async () => {
        await mongoose.connection.close().catch(() => {})
        process.exit(0)
    })
    setTimeout(() => process.exit(1), 10000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
