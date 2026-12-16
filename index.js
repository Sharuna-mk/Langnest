//Loads .env file contents into process.env by default.
require('dotenv').config()

const express= require('express')
const cors = require('cors');
require('./config/db')
const router = require('./router/route');
const paymentController = require('./controllers/paymentController')
const http = require('http')
const { Server } = require('socket.io')
const Chat = require('./models/chatModel')
const socketAuth = require('./middlewares/socketAuth')
const socketManager = require('./config/socketManager')

//create express application
const langnestServer=express();
const server = http.createServer(langnestServer)

//middleware
//cors- to avoid http blocking while sending request from frontend to backend
langnestServer.use(cors())
//since webhook needs raw data and express.json() generates json data use this before 
//langnestServer.post("/api/payment/webhook",express.raw({ type: "application/json" }), paymentController.stripeWebHook);

//Returns middleware that only parses json and only looks at requests where the Content-Type header matches the type option.
langnestServer.use(express.json())

langnestServer.use(router)

//file uploading
// langnestServer.use('/uploads',express.static('./uploads'))

langnestServer.get('/',(req,res)=>{
    res.send("Welcome to Langnest Server")
})

//listen to PORT

const io = new Server(server, {
    pingTimeout: 60000,
    cors: {
        origin: "http://localhost:5173", // frontend URL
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


const PORT =  3000 || process.env.PORT
 //process.env.PORT changes to PORT changed at deployment time

server.listen(PORT,()=>{
    console.log(`Langnest Server Running on PORT ${PORT}`);
    
})