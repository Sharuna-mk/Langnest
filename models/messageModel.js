const mongoose = require('mongoose')

 const messageSchema = mongoose.Schema({
    senderId:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    //receiverId:{
    //    type: mongoose.Schema.Types.ObjectId,
    //    ref:'User',
    //    required:true
    //},
    content:{
        type:String,
        trim:true
    },
    chat:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Chat'
    },
    image:{
        type:String
    },
    seen:{
        type:Boolean,
        default:false
    }
 },{timestamps:true})

 module.exports = mongoose.model('Message',messageSchema)