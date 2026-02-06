//Loads .env file contents into process.env by default.
require('dotenv').config()

const express= require('express')
const cors = require('cors');
require('./config/db')
const router = require('./router/route');
const paymentController = require('./controllers/paymentController')
const http = require('http')
const { Server } = require('socket.io')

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

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

 socket.on("setup", (userId) => {
  socket.join(userId);
  console.log("User joined room:", userId, socket.id);
});


  socket.on("join-chat", (chatId) => {
    socket.join(chatId);
    console.log("Joined chat:", chatId);
  });

socket.on("send-message", (message) => { io.to(message.chat._id).emit("receive-message", message); });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});


const PORT =  3000 || process.env.PORT
 //process.env.PORT changes to PORT changed at deployment time

server.listen(PORT,()=>{
    console.log(`Langnest Server Running on PORT ${PORT}`);
    
})