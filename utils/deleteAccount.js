// Removes a user and everything that only makes sense with them. Runs in a transaction when the
// database supports one (Atlas does); otherwise it deletes in an order that can safely be retried,
// with the user document last.
const mongoose = require('mongoose')
const User = require('../models/userModel')
const Post = require('../models/postModel')
const Comment = require('../models/commentModel')
const Report = require('../models/reportModel')
const Notification = require('../models/notificationModel')
const DailyBugAttempt = require('../models/dailyBugAttemptModel')
const Session = require('../models/sessionModel')
const Chat = require('../models/chatModel')
const ChatState = require('../models/chatStateModel')
const Message = require('../models/messageModel')
const Attachment = require('../models/attachmentModel')
const Connection = require('../models/connectionModel')
const { destroyAttachments } = require('./postAttachments')

const removeUserData = async (userId, session) => {
  const id = new mongoose.Types.ObjectId(String(userId))
  const opts = { session }

  // Their posts and everything on them
  const posts = await Post.find({ userid: id }, '_id attachments', opts).lean()
  const postIds = posts.map((post) => post._id)
  const cloudFiles = posts.flatMap((post) => post.attachments || [])
  await Comment.deleteMany({ postId: { $in: postIds } }, opts)
  await Report.deleteMany({ $or: [{ postId: { $in: postIds } }, { reporterId: id }, { reportedUserId: id }] }, opts)
  await Post.deleteMany({ _id: { $in: postIds } }, opts)

  // Their comments on other posts, keeping those posts' counts right
  const counts = await Comment.aggregate([
    { $match: { userId: id, status: 'active' } },
    { $group: { _id: '$postId', count: { $sum: 1 } } }
  ]).session(session || null)
  if (counts.length) {
    await Post.bulkWrite(counts.map(({ _id, count }) => ({
      updateOne: { filter: { _id }, update: { $inc: { commentsCount: -count } } }
    })), opts)
  }
  await Comment.deleteMany({ userId: id }, opts)

  // Their likes
  await Post.updateMany({ likes: id }, { $pull: { likes: id } }, opts)
  await Comment.updateMany({ likes: id }, { $pull: { likes: id } }, opts)

  // Chats: one-to-one chats go entirely; group chats lose them and their messages
  const directChats = (await Chat.find({ isGroupChat: { $ne: true }, users: id }, '_id', opts).lean()).map((chat) => chat._id)
  const directMessages = (await Message.find({ chat: { $in: directChats } }, '_id', opts).lean()).map((message) => message._id)
  const theirMessages = (await Message.find({ senderId: id }, '_id chat', opts).lean())
  const goneMessages = [...directMessages, ...theirMessages.map((message) => message._id)]
  await Attachment.deleteMany({ $or: [{ messageId: { $in: goneMessages } }, { uploadedBy: id }] }, opts)
  await Message.deleteMany({ _id: { $in: goneMessages } }, opts)
  await Message.updateMany({ 'reactions.userId': id }, { $pull: { reactions: { userId: id } } }, opts)
  await ChatState.deleteMany({ $or: [{ chatId: { $in: directChats } }, { userId: id }] }, opts)
  await Chat.deleteMany({ _id: { $in: directChats } }, opts)

  const groups = await Chat.find({ isGroupChat: true, $or: [{ users: id }, { _id: { $in: theirMessages.map((message) => message.chat) } }] }, null, opts)
  for (const group of groups) {
    group.users = group.users.filter((member) => String(member) !== String(id))
    group.pinnedMessages = group.pinnedMessages.filter((messageId) => !goneMessages.some((gone) => String(gone) === String(messageId)))
    if (group.users.length === 0) {
      await Message.deleteMany({ chat: group._id }, opts)
      await ChatState.deleteMany({ chatId: group._id }, opts)
      await Chat.deleteOne({ _id: group._id }, opts)
      continue
    }
    if (String(group.groupAdmin) === String(id)) group.groupAdmin = group.users[0]
    const latest = await Message.findOne({ chat: group._id }, '_id', opts).sort({ createdAt: -1 }).lean()
    group.latestMessage = latest ? latest._id : undefined
    await group.save(opts)
  }

  await DailyBugAttempt.deleteMany({ user: id }, opts)
  await Connection.deleteMany({ $or: [{ requester: id }, { recipient: id }] }, opts)
  await Notification.deleteMany({ $or: [{ recipient: id }, { sender: id }] }, opts)
  await Session.deleteMany({ user: id }, opts)
  await User.deleteOne({ _id: id }, opts)
  return cloudFiles
}

// Standalone servers (local MongoDB, tests) can't run transactions
const noTransactions = (error) =>
  error?.code === 20 || /Transaction numbers are only allowed|replica set/i.test(error?.message || '')

const deleteAccount = async (userId) => {
  let cloudFiles = []
  try {
    // transaction() can run its callback more than once, so keep only the last result
    await mongoose.connection.transaction(async (session) => { cloudFiles = await removeUserData(userId, session) })
  } catch (error) {
    if (!noTransactions(error)) throw error
    cloudFiles = await removeUserData(userId, null)
  }
  // After the database is clean; a failure here only leaves orphaned files, never a half-deleted account
  await destroyAttachments(cloudFiles).catch((error) => console.error('Cloud cleanup failed:', error.message))
}

module.exports = { deleteAccount }
