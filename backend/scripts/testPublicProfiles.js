const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const mongoose = require('mongoose')
const User = require('../models/userModel')
const Post = require('../models/postModel')
const Comment = require('../models/commentModel')
const Connection = require('../models/connectionModel')
const Notification = require('../models/notificationModel')

const port = 3100
const base = `http://127.0.0.1:${port}`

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
      if (response.ok) {
        const login = await request('/api/login', 'POST', null, { email: 'not-yet-ready@example.test', password: 'x' })
        if (login.status === 400) return
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error('Test server did not start')
}

const main = async () => {
  const mongoUri = process.env.TEST_DB_URI
  if (!mongoUri) throw new Error('Set TEST_DB_URI to an isolated test MongoDB database')

  await mongoose.connect(mongoUri)
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    Comment.deleteMany({}),
    Connection.deleteMany({}),
    Notification.deleteMany({})
  ])

  const alice = await User.create({
    username: 'alice12',
    email: 'alice@example.test',
    password: 'Password1!',
    bio: 'Frontend learner',
    selectedLanguage: 'javascript',
    isPremium: true
  })
  const sharuna = await User.create({
    username: 'sharuna',
    email: 'sharuna@example.test',
    password: 'Password1!',
    bio: 'Backend learner',
    selectedLanguage: 'javascript'
  })

  const posts = await Post.create([
    { userid: alice._id, language: 'javascript', title: 'Event loop', text: 'Microtasks run before timers.', likesCount: 12 },
    { userid: alice._id, language: 'javascript', title: 'Closures', text: 'A closure keeps lexical scope.', likesCount: 5 },
    { userid: sharuna._id, language: 'javascript', title: 'Other post', text: 'Not Alice.', likesCount: 2 }
  ])
  await Comment.create([
    { userId: sharuna._id, postId: posts[0]._id, text: 'Helpful', status: 'active' },
    { userId: sharuna._id, postId: posts[0]._id, text: 'One more', status: 'active' }
  ])
  await Post.updateOne({ _id: posts[0]._id }, { $set: { commentsCount: 2 } })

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
    const aliceLogin = await request('/api/login', 'POST', null, { email: 'alice@example.test', password: 'Password1!' })
    const sharunaLogin = await request('/api/login', 'POST', null, { email: 'sharuna@example.test', password: 'Password1!' })
    assert.equal(aliceLogin.status, 200)
    assert.equal(sharunaLogin.status, 200)
    const aliceToken = aliceLogin.data.token
    const sharunaToken = sharunaLogin.data.token

    const profile = await request(`/api/users/${alice._id}/profile`, 'GET', sharunaToken)
    assert.equal(profile.status, 200)
    assert.equal(profile.data.postCount, 2)
    assert.equal(profile.data.likeCount, 17)
    assert.equal(profile.data.relationship, 'none')
    assert.equal('email' in profile.data, false)
    assert.equal('password' in profile.data, false)

    const selfProfile = await request(`/api/users/${sharuna._id}/profile`, 'GET', sharunaToken)
    assert.equal(selfProfile.data.relationship, 'self')

    const invalidProfile = await request('/api/users/not-an-id/profile', 'GET', sharunaToken)
    assert.equal(invalidProfile.status, 400)
    const invalidPosts = await request('/api/users/not-an-id/posts', 'GET', sharunaToken)
    assert.equal(invalidPosts.status, 400)
    const invalidCursor = await request(`/api/users/${alice._id}/posts?cursor=invalid`, 'GET', sharunaToken)
    assert.equal(invalidCursor.status, 400)
    const unknownProfile = await request(`/api/users/${new mongoose.Types.ObjectId()}/profile`, 'GET', sharunaToken)
    assert.equal(unknownProfile.status, 404)

    const sent = await request(`/api/connections/${alice._id}`, 'POST', sharunaToken)
    assert.equal(sent.status, 201)
    assert.equal(sent.data.relationship, 'pending_sent')
    const pendingSent = await request(`/api/users/${alice._id}/profile`, 'GET', sharunaToken)
    assert.equal(pendingSent.data.relationship, 'pending_sent')
    const pendingOnAlice = await request(`/api/users/${sharuna._id}/profile`, 'GET', aliceToken)
    assert.equal(pendingOnAlice.data.relationship, 'pending_received')

    const duplicate = await request(`/api/connections/${alice._id}`, 'POST', sharunaToken)
    assert.equal(duplicate.status, 409)
    const wrongSelf = await request(`/api/connections/${sharuna._id}`, 'POST', sharunaToken)
    assert.equal(wrongSelf.status, 400)
    const invalidConnection = await request('/api/connections/not-an-id', 'POST', sharunaToken)
    assert.equal(invalidConnection.status, 400)
    const wrongRecipientAccept = await request(`/api/connections/${alice._id}/accept`, 'PUT', sharunaToken)
    assert.equal(wrongRecipientAccept.status, 404)

    await mongoose.connect(mongoUri)
    const requestNotification = await Notification.findOne({ recipient: alice._id, type: 'connection_request' }).lean()
    assert(requestNotification)
    await mongoose.disconnect()

    const accepted = await request(`/api/connections/${sharuna._id}/accept`, 'PUT', aliceToken)
    assert.equal(accepted.status, 200)
    assert.equal(accepted.data.relationship, 'connected')

    await mongoose.connect(mongoUri)
    const acceptNotification = await Notification.findOne({ recipient: sharuna._id, type: 'connection_accept' }).lean()
    assert(acceptNotification)
    await mongoose.disconnect()

    const connectedProfile = await request(`/api/users/${alice._id}/profile`, 'GET', sharunaToken)
    assert.equal(connectedProfile.data.relationship, 'connected')
    assert.equal(connectedProfile.data.connectionCount, 1)
    const connectedDuplicate = await request(`/api/connections/${alice._id}`, 'POST', sharunaToken)
    assert.equal(connectedDuplicate.status, 409)

    const remove = await request(`/api/connections/${alice._id}`, 'DELETE', sharunaToken)
    assert.equal(remove.status, 200)

    const mutual = await request(`/api/connections/${sharuna._id}`, 'POST', aliceToken)
    assert.equal(mutual.status, 201)
    const mutualAuto = await request(`/api/connections/${alice._id}`, 'POST', sharunaToken)
    assert.equal(mutualAuto.status, 200)
    assert.equal(mutualAuto.data.relationship, 'connected')

    await mongoose.connect(mongoUri)
    const autoAcceptNotification = await Notification.findOne({ recipient: alice._id, type: 'connection_accept' }).sort({ createdAt: -1 }).lean()
    assert(autoAcceptNotification)
    await Connection.findOneAndDelete({ pairKey: [String(alice._id), String(sharuna._id)].sort().join(':') })
    await mongoose.disconnect()

    const resend = await request(`/api/connections/${alice._id}`, 'POST', sharunaToken)
    assert.equal(resend.status, 201)
    const decline = await request(`/api/connections/${sharuna._id}/decline`, 'PUT', aliceToken)
    assert.equal(decline.status, 200)
    assert.equal(decline.data.relationship, 'none')

    const resendAgain = await request(`/api/connections/${alice._id}`, 'POST', sharunaToken)
    assert.equal(resendAgain.status, 201)
    const recipientCancel = await request(`/api/connections/${sharuna._id}`, 'DELETE', aliceToken)
    assert.equal(recipientCancel.status, 403)
    const cancel = await request(`/api/connections/${alice._id}`, 'DELETE', sharunaToken)
    assert.equal(cancel.status, 200)

    const firstPage = await request(`/api/users/${alice._id}/posts?limit=1`, 'GET', sharunaToken)
    assert.equal(firstPage.status, 200)
    assert.equal(firstPage.data.posts.length, 1)
    assert.equal(firstPage.data.posts[0].commentsCount, 2)
    assert(firstPage.data.nextCursor)
    assert.equal(JSON.stringify(firstPage.data).includes('email'), false)
    assert.equal(JSON.stringify(firstPage.data).includes('password'), false)

    const secondPage = await request(`/api/users/${alice._id}/posts?limit=1&cursor=${encodeURIComponent(firstPage.data.nextCursor)}`, 'GET', sharunaToken)
    assert.equal(secondPage.status, 200)
    assert.equal(secondPage.data.posts.length, 1)

    console.log('Public profile and connection tests passed')
  } finally {
    server.kill('SIGTERM')
    await mongoose.disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
