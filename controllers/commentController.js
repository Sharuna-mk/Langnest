const mongoose = require('mongoose')
const Comment = require('../models/commentModel')
const Post = require('../models/postModel')
const { notifySafely } = require('./notificationController')

const shorten = (text, max = 60) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

// A reply is a comment that starts with "@name" of someone who commented earlier on the post;
// the longest matching name wins (the same rule as PostComments.jsx). Resolves to that user's id.
const findRepliedUser = async (postId, comment) => {
  if (!comment.text.startsWith('@')) return null
  const earlier = await Comment.find({ postId, status: 'active', _id: { $ne: comment._id }, createdAt: { $lte: comment.createdAt } })
    .select('userId')
    .populate('userId', 'username')
    .lean()
  let target = null
  for (const { userId: user } of earlier) {
    const name = user?.username
    if (!name) continue
    const matches = comment.text === `@${name}` || comment.text.startsWith(`@${name} `)
    if (matches && (!target || name.length > target.username.length)) target = user
  }
  return target ? String(target._id) : null
}

// Tells the post's author and, for a reply, the person replied to. Never fails the comment.
const notifyAboutComment = async (post, comment) => {
  try {
    const sender = comment.userId
    const senderId = String(sender._id)
    const name = sender.username || 'Someone'
    const data = { postId: String(post._id), commentId: String(comment._id) }
    const repliedTo = await findRepliedUser(post._id, comment)
    const author = String(post.userid)

    if (repliedTo && repliedTo !== senderId) {
      await notifySafely({ recipient: repliedTo, sender: senderId, type: 'reply', title: 'New reply', body: `${name} replied to your comment`, data })
    }
    if (author !== repliedTo) {
      await notifySafely({ recipient: author, sender: senderId, type: 'comment', title: 'New comment', body: `${name} commented on your post "${shorten(post.title || '')}"`, data })
    }
  } catch (error) {
    console.error('Comment notification failed:', error.message)
  }
}

exports.getPostComments = async (req, res) => {
  const { postId } = req.params

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: 'Invalid post ID' })
  }

  try {
    const postExists = await Post.exists({ _id: postId })
    if (!postExists) {
      return res.status(404).json({ message: 'Post not found' })
    }

    const comments = await Comment.find({ postId, status: 'active' })
      .populate('userId', 'username profile')
      .sort({ createdAt: 1 })

    return res.status(200).json({ comments })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.addPostComment = async (req, res) => {
  const { postId } = req.params
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : ''

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: 'Invalid post ID' })
  }
  if (!text || text.length > 2000) {
    return res.status(400).json({ message: 'Comments must be between 1 and 2000 characters' })
  }

  try {
    const comment = await Comment.create({
      userId: req.payload.id,
      postId,
      text
    })

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { $inc: { commentsCount: 1 } },
      { new: true }
    ).select('commentsCount userid title')

    if (!updatedPost) {
      await Comment.findByIdAndDelete(comment._id)
      return res.status(404).json({ message: 'Post not found' })
    }

    await comment.populate('userId', 'username profile')
    await notifyAboutComment(updatedPost, comment)
    return res.status(201).json({ comment, commentsCount: updatedPost.commentsCount })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}