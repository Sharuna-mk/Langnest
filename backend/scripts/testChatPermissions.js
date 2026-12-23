// Run with: npm run test:chat-permissions
const test = require('node:test')
const assert = require('node:assert')
const { canMessage, blockFlags, canEditMessage, EDIT_WINDOW_MS } = require('../utils/chatPermissions')

const blocks = [{ blocker: 'a', blocked: 'b' }]

test('canMessage is false in both directions once one side blocks', () => {
  assert.equal(canMessage(blocks, 'a', 'b'), false)
  assert.equal(canMessage(blocks, 'b', 'a'), false)
})

test('canMessage is true for unrelated users and empty lists', () => {
  assert.equal(canMessage(blocks, 'a', 'c'), true)
  assert.equal(canMessage([], 'a', 'b'), true)
  assert.equal(canMessage(undefined, 'a', 'b'), true)
})

test('blockFlags tells the blocker apart from the blocked person', () => {
  assert.deepEqual(blockFlags(blocks, 'a', 'b'), { blockedByMe: true, isBlocked: true })
  assert.deepEqual(blockFlags(blocks, 'b', 'a'), { blockedByMe: false, isBlocked: true })
  assert.deepEqual(blockFlags(blocks, 'a', 'c'), { blockedByMe: false, isBlocked: false })
})

test('ids are compared as strings (ObjectId-like values)', () => {
  const objectIdLike = (id) => ({ toString: () => id })
  assert.equal(canMessage([{ blocker: objectIdLike('a'), blocked: objectIdLike('b') }], 'b', 'a'), false)
})

test('canEditMessage enforces sender, type, unsent state and the 15 minute window', () => {
  const now = Date.now()
  const fresh = { senderId: 'a', content: 'hi', createdAt: new Date(now - 1000) }
  assert.equal(canEditMessage(fresh, 'a', now).ok, true)
  assert.equal(canEditMessage(fresh, 'b', now).status, 403)
  assert.equal(canEditMessage(null, 'a', now).status, 404)
  assert.equal(canEditMessage({ ...fresh, deletedForEveryone: true }, 'a', now).status, 400)
  assert.equal(canEditMessage({ ...fresh, image: 'x' }, 'a', now).status, 400)
  assert.equal(canEditMessage({ ...fresh, audio: 'x' }, 'a', now).status, 400)
  assert.equal(canEditMessage({ ...fresh, createdAt: new Date(now - EDIT_WINDOW_MS - 1) }, 'a', now).status, 400)
  assert.equal(canEditMessage({ ...fresh, createdAt: new Date(now - EDIT_WINDOW_MS + 1000) }, 'a', now).ok, true)
})
