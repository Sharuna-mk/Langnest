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
    audio:{
        type:String
    },
    replyTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message'
    },
    reactions: [{
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        emoji: {
            type: String,
            required: true,
            maxlength: 8
        }
    }],
    deletedFor: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    deletedForEveryone: {
        type: Boolean,
        default: false
    },
    edited: {
        type: Boolean,
        default: false
    },
    editedAt: {
        type: Date
    },
    seen:{
        type:Boolean,
        default:false
    }
 },{timestamps:true})

 module.exports = mongoose.model('Message',messageSchema)