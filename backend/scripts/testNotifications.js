const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const mongoose = require('mongoose')
const User = require('../models/userModel')
const Connection = require('../models/connectionModel')
const Notification = require('../models/notificationModel')

const port = 3100
const base = `http://127.0.0.1:${port}`
const created = { users: [], connections: [], notifications: [] }

const request = async (path, method = 'GET', token, body) => {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: response.status, data }
}

const waitForServer = async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`${base}/`)
      if (response.ok) return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error('Test server did not start')
}

const makeNotification = (recipient, sender, type = 'comment', data = {}) => ({
  recipient,
  sender,
  type,
  title: 'Activity',
  body: 'mentioned you',
  data
})

const main = async () => {
  const mongoUri = process.env.TEST_DB_URI
  if (!mongoUri) throw new Error('Set TEST_DB_URI to an isolated test MongoDB database')

  await mongoose.connect(mongoUri)
  const suffix = `${Date.now()}-${process.pid}`
  const [recipient, requester, otherUser, mutual] = await User.create([
    { username: `recipient-${suffix}`, email: `recipient-${suffix}@example.test`, password: 'Password1!' },
    { username: `requester-${suffix}`, email: `requester-${suffix}@example.test`, password: 'Password1!', profile: 'https://example.test/requester.png' },
    { username: `other-${suffix}`, email: `other-${suffix}@example.test`, password: 'Password1!' },
    { username: `mutual-${suffix}`, email: `mutual-${suffix}@example.test`, password: 'Password1!' }
  ])
  created.users = [recipient._id, requester._id, otherUser._id, mutual._id]

  const acceptedConnections = await Connection.create([
    {
      requester: recipient._id,
      recipient: mutual._id,
      status: 'accepted',
      pairKey: [String(recipient._id), String(mutual._id)].sort().join(':')
    },
    {
      requester: requester._id,
      recipient: mutual._id,
      status: 'accepted',
      pairKey: [String(requester._id), String(mutual._id)].sort().join(':')
    }
  ])
  created.connections.push(...acceptedConnections.map((connection) => connection._id))

  const pending = await Connection.create({
    requester: requester._id,
    recipient: recipient._id,
    status: 'pending',
    pairKey: [String(requester._id), String(recipient._id)].sort().join(':')
  })
  created.connections.push(pending._id)

  const notifications = []
  for (let index = 0; index < 53; index++) {
    notifications.push(makeNotification(recipient._id, requester._id, 'comment', { postId: new mongoose.Types.ObjectId().toString() }))
  }
  notifications.push(makeNotification(recipient._id, requester._id, 'connection_request', { userId: String(requester._id), connectionId: String(pending._id) }))
  notifications.push(makeNotification(otherUser._id, requester._id))
  const inserted = await Notification.insertMany(notifications)
  created.notifications = inserted.map((notification) => notification._id)

  const declinedRequester = await User.create({
    username: `declined-${suffix}`,
    email: `declined-${suffix}@example.test`,
    password: 'Password1!'
  })
  created.users.push(declinedRequester._id)
  const declinedConnection = await Connection.create({
    requester: declinedRequester._id,
    recipient: recipient._id,
    status: 'pending',
    pairKey: [String(declinedRequester._id), String(recipient._id)].sort().join(':')
  })
  created.connections.push(declinedConnection._id)
  const declinedNotification = await Notification.create(makeNotification(
    recipient._id,
    declinedRequester._id,
    'connection_request',
    { userId: String(declinedRequester._id), connectionId: String(declinedConnection._id) }
  ))
  created.notifications.push(declinedNotification._id)
  await mongoose.disconnect()

  const server = spawn(process.execPath, ['index.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port), DBCONNECTIONSTRING: mongoUri },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  server.stdout.on('data', () => {})
  server.stderr.on('data', () => {})

  try {
    await waitForServer()
    const login = async (user) => {
      const result = await request('/api/login', 'POST', null, { email: user.email, password: 'Password1!' })
      assert.equal(result.status, 200)
      return result.data.token
    }
    const recipientToken = await login(recipient)
    const requesterToken = await login(requester)
    const otherToken = await login(otherUser)

    const firstPage = await request('/api/notifications', 'GET', recipientToken)
    assert.equal(firstPage.status, 200)
    assert.equal(firstPage.data.notifications.length, 20)
    assert.equal(firstPage.data.hasMore, true)
    const populated = firstPage.data.notifications.find((item) => item.sender?._id)
    assert.equal(populated.sender.username, requester.username)
    assert.equal(populated.sender.profile, requester.profile)
    const last = firstPage.data.notifications[firstPage.data.notifications.length - 1]
    const cursor = `${new Date(last.createdAt).toISOString()}|${last._id}`
    const secondPage = await request(`/api/notifications?cursor=${encodeURIComponent(cursor)}&limit=5`, 'GET', recipientToken)
    assert.equal(secondPage.status, 200)
    assert.equal(secondPage.data.notifications.length, 5)
    assert.equal(secondPage.data.hasMore, true)
    assert.equal(firstPage.data.notifications.some((item) => secondPage.data.notifications.some((next) => next._id === item._id)), false)
    const cappedPage = await request('/api/notifications?limit=100', 'GET', recipientToken)
    assert.equal(cappedPage.status, 200)
    assert.equal(cappedPage.data.notifications.length, 50)
    assert.equal(cappedPage.data.hasMore, true)
    assert.equal((await request('/api/notifications?cursor=invalid', 'GET', recipientToken)).status, 400)

    const one = firstPage.data.notifications.find((item) => item.type === 'comment')
    assert.equal((await request(`/api/notifications/${one._id}/read`, 'PUT', recipientToken)).status, 200)
    assert(await Notification.exists({ _id: one._id, recipient: recipient._id, isRead: true }))
    assert.equal((await request('/api/notifications/read', 'PUT', recipientToken)).status, 200)
    assert.equal(await Notification.countDocuments({ recipient: recipient._id, isRead: false }), 0)

    const ownToDelete = await Notification.create(makeNotification(recipient._id, requester._id))
    created.notifications.push(ownToDelete._id)
    assert.equal((await request(`/api/notifications/${ownToDelete._id}`, 'DELETE', recipientToken)).status, 200)
    assert.equal(await Notification.exists({ _id: ownToDelete._id }), null)
    assert.equal((await request('/api/notifications/not-an-id/read', 'PUT', recipientToken)).status, 400)
    assert.equal((await request('/api/notifications/not-an-id', 'DELETE', recipientToken)).status, 400)

    const otherNotification = inserted.find((item) => String(item.recipient) === String(otherUser._id))
    assert.equal((await request(`/api/notifications/${otherNotification._id}/read`, 'PUT', recipientToken)).status, 404)
    assert.equal((await request(`/api/notifications/${otherNotification._id}`, 'DELETE', recipientToken)).status, 404)
    assert.equal((await request(`/api/notifications/${otherNotification._id}/read`, 'PUT', otherToken)).status, 200)

    const requests = await request('/api/connections/requests', 'GET', recipientToken)
    assert.equal(requests.status, 200)
    const pendingResult = requests.data.requests.find((item) => String(item._id) === String(pending._id))
    assert(pendingResult)
    assert.equal(pendingResult.user.username, requester.username)
    assert.equal(pendingResult.mutualCount, 1)
    assert.equal((await request(`/api/connections/${requester._id}/accept`, 'PUT', requesterToken)).status, 404)
    assert.equal((await request('/api/connections/not-an-id/accept', 'PUT', recipientToken)).status, 400)
    assert.equal((await request(`/api/connections/${requester._id}/accept`, 'PUT', recipientToken)).status, 200)
    assert(await Notification.exists({
      recipient: recipient._id,
      type: 'connection_request',
      'data.connectionId': String(pending._id),
      isRead: true
    }))

    assert.equal((await request(`/api/connections/${declinedRequester._id}/decline`, 'PUT', requesterToken)).status, 404)
    assert.equal((await request(`/api/connections/${declinedRequester._id}/decline`, 'PUT', recipientToken)).status, 200)
    assert(await Notification.exists({
      _id: declinedNotification._id,
      isRead: true
    }))
    assert.equal(await Connection.exists({ _id: declinedConnection._id }), null)
    assert.equal((await request('/api/connections/not-an-id/decline', 'PUT', recipientToken)).status, 400)

    console.log('Notification and connection request tests passed')
  } finally {
    server.kill('SIGTERM')
    await mongoose.connect(mongoUri)
    await Promise.all([
      User.deleteMany({ _id: { $in: created.users } }),
      Connection.deleteMany({ _id: { $in: created.connections } }),
      Notification.deleteMany({ _id: { $in: created.notifications } })
    ])
    await mongoose.disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
