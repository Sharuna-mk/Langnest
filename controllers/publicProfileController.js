const mongoose = require('mongoose')
const User = require('../models/userModel')
const Post = require('../models/postModel')
const Comment = require('../models/commentModel')
const Connection = require('../models/connectionModel')
const Notification = require('../models/notificationModel')
const Block = require('../models/blockModel')
const { notifySafely } = require('./notificationController')
const { escapeRegex, normalizeQuery } = require('../utils/peopleSearch')
const { MAX_SCAN, orderedOtherIds, pageOf, toConnectionPerson } = require('../utils/connectionList')

const validId = (id) => mongoose.isValidObjectId(String(id || ''))

const pairKey = (left, right) =>
  [String(left), String(right)].sort().join(':')

const getConnection = (left, right) =>
  Connection.findOne({ pairKey: pairKey(left, right) }).lean()

const markConnectionRequestRead = (connection) => Notification.updateOne({
  recipient: connection.recipient,
  sender: connection.requester,
  type: 'connection_request',
  'data.connectionId': String(connection._id),
  isRead: false
}, {
  $set: { isRead: true, readAt: new Date() }
})

const serializeRelationship = (viewerId, profileId, connection) => {
  if (String(viewerId) === String(profileId)) return 'self'
  if (!connection) return 'none'
  if (connection.status === 'accepted') return 'connected'
  if (String(connection.requester) === String(viewerId)) return 'pending_sent'
  return 'pending_received'
}

exports.getPublicProfile = async (req, res) => {
  const profileId = req.params.id
  if (!validId(profileId)) return res.status(400).json({ message: 'Invalid user ID' })

  try {
    const user = await User.findById(profileId)
      .select('_id username bio profile selectedLanguage isPremium createdAt')
      .lean()
    if (!user) return res.status(404).json({ message: 'User not found' })

    const [postStats, connectionCount, connection] = await Promise.all([
      Post.aggregate([
        { $match: { userid: user._id, status: 'active' } },
        { $group: { _id: null, postCount: { $sum: 1 }, likeCount: { $sum: { $ifNull: ['$likesCount', 0] } } } }
      ]),
      Connection.countDocuments({
        status: 'accepted',
        $or: [{ requester: user._id }, { recipient: user._id }]
      }),
      getConnection(req.payload.id, profileId)
    ])

    const stats = postStats[0] || { postCount: 0, likeCount: 0 }
    return res.status(200).json({
      _id: user._id,
      username: user.username,
      bio: user.bio === 'undefined' || user.bio === 'null' ? '' : (user.bio || ''),
      profile: user.profile || '',
      selectedLanguage: user.selectedLanguage || '',
      isPremium: Boolean(user.isPremium),
      joinedAt: user.createdAt,
      postCount: stats.postCount,
      likeCount: stats.likeCount,
      connectionCount,
      relationship: serializeRelationship(req.payload.id, profileId, connection)
    })
  } catch (error) {
    console.error('Public profile error:', error)
    return res.status(500).json({ message: 'Could not load profile' })
  }
}

// People connected to this user, newest first. Any signed-in user can view it, like the profile itself.
exports.getConnections = async (req, res) => {
  const profileId = req.params.id
  if (!validId(profileId)) return res.status(400).json({ message: 'Invalid user ID' })
  if (typeof req.query.q === 'object') return res.status(400).json({ message: 'Invalid search' })

  const viewerId = req.payload.id
  const q = normalizeQuery(req.query.q)

  try {
    if (!await User.exists({ _id: profileId })) return res.status(404).json({ message: 'User not found' })

    const [connections, blocks] = await Promise.all([
      Connection.find({ status: 'accepted', $or: [{ requester: profileId }, { recipient: profileId }] })
        .sort({ updatedAt: -1 })
        .limit(MAX_SCAN)
        .select('requester recipient')
        .lean(),
      Block.find({ $or: [{ blocker: viewerId }, { blocked: viewerId }] }).select('blocker blocked').lean()
    ])

    // never show someone the viewer blocked or who blocked the viewer
    const hidden = new Set(blocks.map((block) => String(block.blocker) === String(viewerId) ? String(block.blocked) : String(block.blocker)))
    const ids = orderedOtherIds(connections, profileId, hidden)

    const filter = { _id: { $in: ids } }
    if (q) filter.username = { $regex: escapeRegex(q), $options: 'i' }
    const users = await User.find(filter).select('_id username profile selectedLanguage').lean()
    const byId = new Map(users.map((user) => [String(user._id), user]))
    const matches = ids.map((id) => byId.get(id)).filter(Boolean)

    const { items, page, hasMore } = pageOf(matches, req.query.page)
    return res.status(200).json({ total: matches.length, page, hasMore, connections: items.map(toConnectionPerson) })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

exports.getPublicPosts = async (req, res) => {
  const profileId = req.params.id
  if (!validId(profileId)) return res.status(400).json({ message: 'Invalid user ID' })

  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 20)
  let cursor = null
  if (req.query.cursor) {
    const parts = String(req.query.cursor).split('|')
    if (parts.length !== 2) return res.status(400).json({ message: 'Invalid post cursor' })
    const createdAt = new Date(parts[0])
    if (Number.isNaN(createdAt.getTime()) || !mongoose.isValidObjectId(parts[1])) {
      return res.status(400).json({ message: 'Invalid post cursor' })
    }
    cursor = { createdAt, _id: new mongoose.Types.ObjectId(parts[1]) }
  }

  try {
    const author = await User.findById(profileId).select('_id username profile isPremium').lean()
    if (!author) return res.status(404).json({ message: 'User not found' })

    const filter = { userid: profileId, status: 'active' }
    if (cursor) {
      filter.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: cursor._id } }
      ]
    }

    const posts = await Post.find(
      filter,
      '_id title text imageUrl uploadImages videoUrl attachments likes likesCount commentsCount createdAt language'
    ).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean()

    const hasMore = posts.length > limit
    const page = hasMore ? posts.slice(0, limit) : posts
    const postIds = page.map((post) => post._id)
    const commentCounts = await Comment.aggregate([
      { $match: { postId: { $in: postIds }, status: 'active' } },
      { $group: { _id: '$postId', count: { $sum: 1 } } }
    ])
    const countByPost = new Map(commentCounts.map((item) => [String(item._id), item.count]))

    const tilePosts = page.map((post) => ({
      _id: post._id,
      title: post.title,
      text: post.text,
      imageUrl: post.imageUrl || [],
      uploadImages: post.uploadImages || [],
      videoUrl: post.videoUrl || '',
      attachments: post.attachments || [],
      likes: post.likes || [],
      // same shape as a feed post, so the profile can show full posts
      userid: { _id: author._id, username: author.username, profile: author.profile, isPremium: Boolean(author.isPremium) },
      likesCount: Number(post.likesCount) || 0,
      commentsCount: countByPost.get(String(post._id)) || 0,
      createdAt: post.createdAt,
      language: post.language
    }))

    const last = page[page.length - 1]
    const nextCursor = hasMore && last
      ? `${last.createdAt.toISOString()}|${String(last._id)}`
      : null

    return res.status(200).json({ posts: tilePosts, nextCursor })
  } catch (error) {
    console.error('Public posts error:', error)
    return res.status(500).json({ message: 'Could not load posts' })
  }
}

exports.getConnectionRequests = async (req, res) => {
  const userId = req.payload.id
  try {
    const requests = await Connection.find({ recipient: userId, status: 'pending' })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('requester', '_id username profile selectedLanguage')
      .lean()
    const validRequests = requests.filter((request) => request.requester)
    if (!validRequests.length) return res.status(200).json({ requests: [] })

    const requesterIds = validRequests.map((request) => request.requester._id)
    const viewerConnections = await Connection.find({
      status: 'accepted',
      $or: [{ requester: userId }, { recipient: userId }]
    }).select('requester recipient').lean()
    const mutualUserIds = viewerConnections.map((connection) =>
      String(connection.requester) === String(userId) ? connection.recipient : connection.requester
    )

    const mutualCounts = await Connection.aggregate([
      {
        $match: {
          status: 'accepted',
          $or: [
            { requester: { $in: requesterIds }, recipient: { $in: mutualUserIds } },
            { recipient: { $in: requesterIds }, requester: { $in: mutualUserIds } }
          ]
        }
      },
      {
        $project: {
          pairs: [
            { candidate: '$requester', mutual: '$recipient' },
            { candidate: '$recipient', mutual: '$requester' }
          ]
        }
      },
      { $unwind: '$pairs' },
      {
        $match: {
          $expr: {
            $and: [
              { $in: ['$pairs.candidate', requesterIds] },
              { $in: ['$pairs.mutual', mutualUserIds] },
              { $ne: ['$pairs.mutual', new mongoose.Types.ObjectId(userId)] }
            ]
          }
        }
      },
      { $group: { _id: '$pairs.candidate', mutualCount: { $sum: 1 } } }
    ])
    const countByRequester = new Map(mutualCounts.map((item) => [String(item._id), item.mutualCount]))

    return res.status(200).json({
      requests: validRequests.map((request) => ({
        _id: request._id,
        user: request.requester,
        mutualCount: countByRequester.get(String(request.requester._id)) || 0,
        createdAt: request.createdAt
      }))
    })
  } catch (error) {
    console.error('Connection requests error:', error)
    return res.status(500).json({ message: 'Could not load connection requests' })
  }
}

exports.sendConnectionRequest = async (req, res) => {
  const recipientId = req.params.id
  const requesterId = req.payload.id
  if (!validId(recipientId)) return res.status(400).json({ message: 'Invalid user ID' })
  if (String(requesterId) === String(recipientId)) return res.status(400).json({ message: 'You cannot connect with yourself' })

  try {
    if (!await User.exists({ _id: recipientId })) return res.status(404).json({ message: 'User not found' })
    const key = pairKey(requesterId, recipientId)
    let connection = await Connection.findOne({ pairKey: key })

    if (connection?.status === 'accepted') return res.status(409).json({ message: 'You are already connected' })
    if (connection?.status === 'pending') {
      if (String(connection.requester) === String(requesterId)) {
        return res.status(409).json({ message: 'Connection request already sent' })
      }
      connection.status = 'accepted'
      await connection.save()
      await notifySafely({
        recipient: connection.requester,
        sender: connection.recipient,
        type: 'connection_accept',
        title: 'Connection accepted',
        body: 'Your connection request was accepted',
        data: { userId: String(connection.recipient) }
      })
      return res.status(200).json({ relationship: 'connected', connection })
    }

    connection = await Connection.create({
      requester: requesterId,
      recipient: recipientId,
      status: 'pending',
      pairKey: key
    })
    await notifySafely({
      recipient: recipientId,
      sender: requesterId,
      type: 'connection_request',
      title: 'Connection request',
      body: 'Sent you a connection request',
      data: { userId: String(requesterId), connectionId: String(connection._id) }
    })
    return res.status(201).json({ relationship: 'pending_sent', connection })
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'A connection already exists' })
    console.error('Connection request error:', error)
    return res.status(500).json({ message: 'Could not send connection request' })
  }
}

exports.acceptConnection = async (req, res) => {
  const requesterId = req.params.id
  const recipientId = req.payload.id
  if (!validId(requesterId)) return res.status(400).json({ message: 'Invalid user ID' })
  try {
    const connection = await Connection.findOne({
      pairKey: pairKey(requesterId, recipientId),
      requester: requesterId,
      recipient: recipientId,
      status: 'pending'
    })
    if (!connection) return res.status(404).json({ message: 'Pending connection request not found' })
    connection.status = 'accepted'
    await connection.save()
    await markConnectionRequestRead(connection)
    await notifySafely({
      recipient: requesterId,
      sender: recipientId,
      type: 'connection_accept',
      title: 'Connection accepted',
      body: 'Accepted your connection request',
      data: { userId: String(recipientId) }
    })
    return res.status(200).json({ relationship: 'connected', connection })
  } catch (error) {
    console.error('Accept connection error:', error)
    return res.status(500).json({ message: 'Could not accept connection request' })
  }
}

exports.declineConnection = async (req, res) => {
  const requesterId = req.params.id
  const recipientId = req.payload.id
  if (!validId(requesterId)) return res.status(400).json({ message: 'Invalid user ID' })
  try {
    const connection = await Connection.findOne({
      pairKey: pairKey(requesterId, recipientId),
      requester: requesterId,
      recipient: recipientId,
      status: 'pending'
    })
    if (!connection) return res.status(404).json({ message: 'Pending connection request not found' })
    await Connection.deleteOne({ _id: connection._id, status: 'pending' })
    await markConnectionRequestRead(connection)
    return res.status(200).json({ relationship: 'none' })
  } catch (error) {
    console.error('Decline connection error:', error)
    return res.status(500).json({ message: 'Could not decline connection request' })
  }
}

exports.deleteConnection = async (req, res) => {
  const otherId = req.params.id
  const userId = req.payload.id
  if (!validId(otherId)) return res.status(400).json({ message: 'Invalid user ID' })
  try {
    const connection = await Connection.findOne({
      pairKey: pairKey(userId, otherId)
    })
    if (!connection) return res.status(404).json({ message: 'Connection not found' })
    if (connection.status === 'pending' && String(connection.requester) !== String(userId)) {
      return res.status(403).json({ message: 'Only the sender can cancel this request' })
    }
    await Connection.deleteOne({ _id: connection._id })
    return res.status(200).json({ relationship: 'none' })
  } catch (error) {
    console.error('Delete connection error:', error)
    return res.status(500).json({ message: 'Could not update connection' })
  }
}
