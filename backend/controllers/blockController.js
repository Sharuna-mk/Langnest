const mongoose = require('mongoose')
const Block = require('../models/blockModel')
const ChatReport = require('../models/chatReportModel')
const Chat = require('../models/chatModel')
const Message = require('../models/messageModel')
const User = require('../models/userModel')
const Connection = require('../models/connectionModel')
const { getIO } = require('../config/socketManager')
const { createAttemptLimiter } = require('../utils/attemptLimiter')

const reportLimiter = createAttemptLimiter({ max: 5, windowMs: 60 * 60 * 1000 })
const REASONS = ['spam', 'harassment', 'inappropriate', 'other']

const pairKey = (left, right) => [String(left), String(right)].sort().join(':')

const findDirectChat = (a, b) =>
  Chat.findOne({ isGroupChat: false, users: { $all: [a, b], $size: 2 } }).select('_id')

exports.blockUser = async (req, res) => {
  const me = req.payload.id
  const { userId } = req.params
  if (!mongoose.isValidObjectId(userId)) return res.status(400).json({ message: 'Invalid user ID' })
  if (String(userId) === String(me)) return res.status(400).json({ message: "You can't block yourself" })

  try {
    if (!await User.exists({ _id: userId })) return res.status(404).json({ message: 'User not found' })

    // upsert keeps blocking idempotent
    await Block.updateOne({ blocker: me, blocked: userId }, { $setOnInsert: { blocker: me, blocked: userId } }, { upsert: true })
    await Connection.deleteOne({ pairKey: pairKey(me, userId) })

    const chat = await findDirectChat(me, userId)
    if (chat) getIO()?.to(String(userId)).emit('chat-blocked', { chatId: String(chat._id) })
    return res.status(200).json({ userId, blocked: true, chatId: chat ? String(chat._id) : null })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.unblockUser = async (req, res) => {
  const me = req.payload.id
  const { userId } = req.params
  if (!mongoose.isValidObjectId(userId)) return res.status(400).json({ message: 'Invalid user ID' })

  try {
    await Block.deleteOne({ blocker: me, blocked: userId })
    const chat = await findDirectChat(me, userId)
    // tell the other side only when nobody blocks anymore
    const stillBlocked = await Block.exists({ blocker: userId, blocked: me })
    if (chat && !stillBlocked) {
      getIO()?.to(String(userId)).emit('chat-unblocked', { chatId: String(chat._id) })
    }
    // the other person may still have blocked me, so the chat can stay locked
    return res.status(200).json({ userId, blocked: false, chatId: chat ? String(chat._id) : null, isBlocked: Boolean(stillBlocked) })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.listBlocked = async (req, res) => {
  try {
    const blocks = await Block.find({ blocker: req.payload.id })
      .sort({ createdAt: -1 })
      .populate('blocked', 'username profile')
    return res.status(200).json(blocks.filter((block) => block.blocked).map((block) => ({
      _id: block.blocked._id,
      username: block.blocked.username,
      profile: block.blocked.profile,
      blockedAt: block.createdAt
    })))
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.reportUser = async (req, res) => {
  const me = String(req.payload.id)
  const { targetUserId, chatId, messageId, reason } = req.body || {}
  const details = typeof req.body?.details === 'string' ? req.body.details.trim() : ''

  if (!mongoose.isValidObjectId(targetUserId)) return res.status(400).json({ message: 'A valid user is required' })
  if (String(targetUserId) === me) return res.status(400).json({ message: "You can't report yourself" })
  if (!REASONS.includes(reason)) return res.status(400).json({ message: 'Choose a valid reason' })
  if (details.length > 500) return res.status(400).json({ message: 'Details can be up to 500 characters' })
  if (chatId && !mongoose.isValidObjectId(chatId)) return res.status(400).json({ message: 'Invalid chat ID' })
  if (messageId && !mongoose.isValidObjectId(messageId)) return res.status(400).json({ message: 'Invalid message ID' })

  const wait = reportLimiter.retryAfter(me)
  if (wait > 0) return res.status(429).json({ message: 'You have sent too many reports. Try again later.' })

  try {
    if (!await User.exists({ _id: targetUserId })) return res.status(404).json({ message: 'User not found' })

    // a reported chat or message must be one the reporter can see
    if (chatId && !await Chat.exists({ _id: chatId, users: me })) {
      return res.status(403).json({ message: 'You are not a member of this chat' })
    }
    if (messageId) {
      const message = await Message.findById(messageId).select('chat senderId')
      if (!message) return res.status(404).json({ message: 'Message not found' })
      if (!await Chat.exists({ _id: message.chat, users: me })) {
        return res.status(403).json({ message: 'You are not a member of this chat' })
      }
      if (String(message.senderId) !== String(targetUserId)) {
        return res.status(400).json({ message: 'That message was not sent by this user' })
      }
    }

    await ChatReport.create({
      reporter: me,
      targetUser: targetUserId,
      chat: chatId || undefined,
      message: messageId || undefined,
      reason,
      details: details || undefined
    })
    reportLimiter.fail(me)
    return res.status(201).json({ reported: true })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}
