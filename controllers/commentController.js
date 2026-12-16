const mongoose = require('mongoose')
const Comment = require('../models/commentModel')
const Post = require('../models/postModel')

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
    ).select('commentsCount')

    if (!updatedPost) {
      await Comment.findByIdAndDelete(comment._id)
      return res.status(404).json({ message: 'Post not found' })
    }

    await comment.populate('userId', 'username profile')
    return res.status(201).json({ comment, commentsCount: updatedPost.commentsCount })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}