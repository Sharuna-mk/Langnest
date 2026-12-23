const mongoose = require('mongoose')

const postSchema = mongoose.Schema({
    userid: {
        //MongoDB relationship uses ObjectId reference with a string based model name in ref
        type: mongoose.Schema.Types.ObjectId, //type is not string cuz _id is objectId and should refer to it
        ref: 'User',
        required: true
    },
    language: {
        type: String,
        required: true,
        index: true // helps search
    },
    title: {
        type: String,
        required: true,
        index: true
    },
    text: {
        type: String,
        required: true
    },
    uploadImages: {
        type: Array,
        required: false
    },
    imageUrl:{
        type: Array,
        required: false
    },
    videoUrl:{
        type:String,
        required: false
    },
    // Everything attached to the post. imageUrl/videoUrl above stay filled in for older screens.
    attachments: [{
        _id: false,
        url: String,
        publicId: String,
        type: { type: String, enum: ['image', 'video', 'document', 'code'], required: true },
        name: String,
        size: Number,
        mimeType: String,
        language: String,
        content: String
    }],
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref:'User'
    }],
    likesCount:{
        type:Number,
        default:0
    },
    commentsCount: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ["active", "draft", "deleted"],
        default: "active"
    },
},
    { timestamps: true }// add two field createdat and updatedat automatically
)

module.exports = mongoose.model("Post", postSchema)