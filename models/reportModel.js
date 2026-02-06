const mongoose = require('mongoose')

const reportSchema = new mongoose.Schema({
  postId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Post",
    required: true
  },
  reportedUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  reporterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  reason: {
    type: String,
    enum: ["Fraud", "Spam", "Harassment", "Misinformation", "Sexual content","Fake Account","Infringement","Violence",'Hate Speech'],
    required: true
  },
  status: {
    type: String,
    enum: ["pending", "ignored", "action_taken"],
    default: "pending"
  }
}, { timestamps: true });

module.exports = mongoose.model('Report',reportSchema)