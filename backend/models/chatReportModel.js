const mongoose = require('mongoose')

// Reports about people or messages in chats. Post reports live in reportModel.js.
const chatReportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat' },
  message: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  reason: { type: String, enum: ['spam', 'harassment', 'inappropriate', 'other'], required: true },
  details: { type: String, trim: true, maxlength: 500 },
  status: { type: String, enum: ['open', 'reviewed', 'dismissed'], default: 'open' }
}, { timestamps: true })

module.exports = mongoose.model('ChatReport', chatReportSchema)
