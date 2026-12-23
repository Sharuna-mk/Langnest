const Message = require('../models/messageModel')
const User = require('../models/userModel')
const Chat = require('../models/chatModel')
const mongoose = require('mongoose')
const { getIO } = require('../config/socketManager')
const cloudinary = require('../config/cloudinary')
const ChatState = require('../models/chatStateModel')
const Block = require('../models/blockModel')
const { canMessage, canEditMessage, MAX_EDIT_LENGTH } = require('../utils/chatPermissions')

const uploadMessageAttachment = (file) => new Promise((resolve, reject) => {
  const isImage = file.mimetype.startsWith('image/')
  const upload = cloudinary.uploader.upload_stream({
    folder: isImage ? 'langnest/messages' : 'langnest/voice-notes',
    resource_type: isImage ? 'image' : 'video'
  }, (error, result) => {
    if (error) return reject(error)
    resolve(result.secure_url)
  })

  upload.end(file.buffer)
})

// //get all user except the logged in user
// exports.getUserForSidebar = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const chats = await Message.aggregate([
//       {
//         $match: {
//           $or: [
//             { senderId: userId },
//             { receiverId: userId }
//           ]
//         }
//       },
//       {
//         $project: {
//           otherUser: {
//             $cond: [
//               { $eq: ["$senderId", userId] },
//               "$receiverId",
//               "$senderId"
//             ]
//           },
//           createdAt: 1
//         }
//       },
//       {
//         $group: {
//           _id: "$otherUser",
//           lastMessageAt: { $max: "$createdAt" }
//         }
//       },
//       {
//         $sort: { lastMessageAt: -1 }
//       }
//     ]);

//     const userIds = chats.map(chat => chat._id);

//     
//     const users = await User.find({ _id: { $in: userIds } })
//       .select("-password");

//    
//     const unseenCounts = await Message.aggregate([
//       {
//         $match: {
//           receiverId: userId,
//           seen: false
//         }
//       },
//       {
//         $group: {
//           _id: "$senderId",
//           count: { $sum: 1 }
//         }
//       }
//     ]);

//     // Convert unseen counts to object
//     const unseenmsg = {};
//     unseenCounts.forEach(item => {
//       unseenmsg[item._id] = item.count;
//     });

//     res.status(200).json({
//       success: true,
//       users,
//       unseenmsg
//     });

//   } catch (error) {
//     console.error("Sidebar error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Failed to fetch sidebar users"
//     });
//   }
// };

//send Messages

exports.sendMessage = async (req, res) => {
  const { content, chatId, replyToId } = req.body || {};
  const senderId = req.payload.id;
  const trimmedContent = typeof content === 'string' ? content.trim() : ''

  try {
    if ((!trimmedContent && !req.file) || trimmedContent.length > 5000 || !mongoose.isValidObjectId(chatId)) {
      return res.status(400).json({ message: 'A chat and either text or an attachment are required' })
    }

    const chat = await Chat.findOne({ _id: chatId, users: senderId })
    if (!chat) return res.status(403).json({ message: 'You are not a member of this chat' })

    // blocking stops 1:1 messages in both directions; groups are not affected
    if (!chat.isGroupChat) {
      const otherId = chat.users.find((userId) => String(userId) !== String(senderId))
      const blocks = await Block.find({
        $or: [{ blocker: senderId, blocked: otherId }, { blocker: otherId, blocked: senderId }]
      }).select('blocker blocked').lean()
      if (!canMessage(blocks, senderId, otherId)) {
        return res.status(403).json({ message: "You can't reply to this conversation" })
      }
    }

    if (replyToId && !mongoose.isValidObjectId(replyToId)) {
      return res.status(400).json({ message: 'Invalid reply target' })
    }
    const replyTo = replyToId ? await Message.findOne({ _id: replyToId, chat: chatId }) : null
    if (replyToId && !replyTo) return res.status(404).json({ message: 'Reply target not found' })

    const messageData = {
      senderId,
      chat: chatId,
    }
    if (trimmedContent) messageData.content = trimmedContent
    if (replyTo) messageData.replyTo = replyTo._id

    if (req.file) {
      const fileUrl = await uploadMessageAttachment(req.file)
      if (req.file.mimetype.startsWith('image/')) messageData.image = fileUrl
      else messageData.audio = fileUrl
    }

    const savedMessage = await Message.create(messageData)

    const recipientIds = chat.users.filter((userId) => String(userId) !== String(senderId))
    await Promise.all(recipientIds.map((userId) => ChatState.findOneAndUpdate(
      { chatId, userId },
      { $inc: { unreadCount: 1 }, $set: { isHidden: false } },
      { upsert: true, setDefaultsOnInsert: true }
    )))

    await Chat.findByIdAndUpdate(chatId, { latestMessage: savedMessage._id })
    const message = await Message.findById(savedMessage._id)
      .populate('senderId', 'username profile')
      .populate({ path: 'replyTo', populate: { path: 'senderId', select: 'username profile' } })
      .populate({ path: 'chat', populate: { path: 'users', select: 'username profile' } })

    const io = getIO()
    if (io) io.to(chatId).emit('receive-message', message)

    return res.status(201).json(message)

  } catch (error) {
    console.error('sendMessage failed:', error)
    return res.status(500).json({ message: 'Unable to send the message. Check the backend upload configuration and try again.' })
  }
};


exports.fetchMessages = async (req, res) => {
  
  try {
    const { chatId } = req.params
    if (!mongoose.isValidObjectId(chatId)) {
      return res.status(400).json({ message: 'Invalid chat ID' })
    }

    const chat = await Chat.findOne({ _id: chatId, users: req.payload.id }).select('pinnedMessages')
    if (!chat) return res.status(403).json({ message: 'You are not a member of this chat' })

    const state = await ChatState.findOne({ chatId, userId: req.payload.id }).select('clearedAt').lean()
    const filter = { chat: chatId }
    if (state?.clearedAt) filter.createdAt = { $gt: state.clearedAt }

    const messages = await Message.find(filter)
      .populate('senderId', 'username profile')
      .populate({ path: 'replyTo', populate: { path: 'senderId', select: 'username profile' } })
      .sort({ createdAt: 1 })

    const visibleMessages = messages
      .filter((message) => !message.deletedFor.some((userId) => String(userId) === String(req.payload.id)))
      .map((message) => ({ ...message.toObject(), isPinned: chat.pinnedMessages.some((id) => String(id) === String(message._id)) }))
    return res.status(200).json(visibleMessages)
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }

}

exports.editMessage = async (req, res) => {
  const { messageId } = req.params
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : ''
  if (!mongoose.isValidObjectId(messageId)) return res.status(400).json({ message: 'Invalid message ID' })
  if (!content) return res.status(400).json({ message: 'A message cannot be empty' })
  if (content.length > MAX_EDIT_LENGTH) return res.status(400).json({ message: `Messages can be up to ${MAX_EDIT_LENGTH} characters` })

  try {
    const message = await Message.findById(messageId)
    const verdict = canEditMessage(message, req.payload.id)
    if (!verdict.ok) return res.status(verdict.status).json({ message: verdict.message })
    if (!await Chat.exists({ _id: message.chat, users: req.payload.id })) {
      return res.status(403).json({ message: 'You are not a member of this chat' })
    }

    message.content = content
    message.edited = true
    message.editedAt = new Date()
    await message.save()

    // only the changed fields, so populated fields (sender, reply) on other clients stay intact
    const update = {
      _id: message._id,
      chat: message.chat,
      content: message.content,
      edited: true,
      editedAt: message.editedAt
    }
    getIO()?.to(String(message.chat)).emit('message-updated', { message: update })
    return res.status(200).json(update)
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.setMessageReaction = async (req, res) => {
  const { messageId } = req.params
  const { emoji } = req.body || {}
  const userId = req.payload.id
  const allowedEmoji = new Set(['❤️', '😂', '😮', '😢', '👍', '🙏'])
  if (!mongoose.isValidObjectId(messageId) || (emoji !== null && !allowedEmoji.has(emoji))) {
    return res.status(400).json({ message: 'Choose a supported reaction' })
  }

  try {
    const message = await Message.findById(messageId)
    if (!message) return res.status(404).json({ message: 'Message not found' })
    if (!await Chat.exists({ _id: message.chat, users: userId })) {
      return res.status(403).json({ message: 'You are not a member of this chat' })
    }

    message.reactions = message.reactions.filter((reaction) => String(reaction.userId) !== String(userId))
    if (emoji) message.reactions.push({ userId, emoji })
    await message.save()
    const updatedMessage = await Message.findById(messageId).populate('reactions.userId', 'username profile')
    getIO()?.to(String(message.chat)).emit('message-updated', { message: updatedMessage })
    return res.status(200).json(updatedMessage)
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.setMessagePinned = async (req, res) => {
  const { messageId } = req.params
  const isPinned = req.body?.isPinned
  if (!mongoose.isValidObjectId(messageId) || typeof isPinned !== 'boolean') {
    return res.status(400).json({ message: 'A valid message and pinned state are required' })
  }

  try {
    const message = await Message.findById(messageId)
    if (!message) return res.status(404).json({ message: 'Message not found' })
    const chat = await Chat.findOne({ _id: message.chat, users: req.payload.id })
    if (!chat) return res.status(403).json({ message: 'You are not a member of this chat' })

    await Chat.updateOne(
      { _id: chat._id },
      isPinned ? { $addToSet: { pinnedMessages: message._id } } : { $pull: { pinnedMessages: message._id } }
    )
    getIO()?.to(String(chat._id)).emit('message-pin-updated', { messageId, isPinned })
    return res.status(200).json({ messageId, isPinned })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.deleteMessage = async (req, res) => {
  const { messageId } = req.params
  const { scope = 'me' } = req.body || {}
  const userId = req.payload.id
  if (!mongoose.isValidObjectId(messageId) || !['me', 'everyone'].includes(scope)) {
    return res.status(400).json({ message: 'Choose a valid message deletion scope' })
  }

  try {
    const message = await Message.findById(messageId)
    if (!message) return res.status(404).json({ message: 'Message not found' })
    if (!await Chat.exists({ _id: message.chat, users: userId })) {
      return res.status(403).json({ message: 'You are not a member of this chat' })
    }

    if (scope === 'everyone') {
      if (String(message.senderId) !== String(userId)) {
        return res.status(403).json({ message: 'Only the sender can unsend this message' })
      }
      message.deletedForEveryone = true
      message.content = ''
      message.image = undefined
      message.audio = undefined
      message.reactions = []
      await message.save()
      getIO()?.to(String(message.chat)).emit('message-updated', {
        message: { ...message.toObject(), content: 'Message unsent' }
      })
      return res.status(200).json({ messageId, scope, deletedForEveryone: true })
    }

    await Message.updateOne({ _id: messageId }, { $addToSet: { deletedFor: userId } })
    getIO()?.to(String(message.chat)).emit('message-hidden', { messageId, userId: String(userId) })
    return res.status(200).json({ messageId, scope, deleted: true })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}