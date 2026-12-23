const mongoose = require('mongoose')

const chatStateSchema = mongoose.Schema({
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  unreadCount: { type: Number, default: 0 },
  isPinned: { type: Boolean, default: false },
  isHidden: { type: Boolean, default: false },
  lastReadAt: { type: Date },
  clearedAt: { type: Date }
}, { timestamps: true })

chatStateSchema.index({ chatId: 1, userId: 1 }, { unique: true })

module.exports = mongoose.model('ChatState', chatStateSchema)