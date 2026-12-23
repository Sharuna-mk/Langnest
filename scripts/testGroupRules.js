// Run with: npm run test:group-rules
const test = require('node:test')
const assert = require('node:assert')
const { canRemoveMember, pickNextAdmin } = require('../utils/groupRules')

const group = { isGroupChat: true, groupAdmin: 'a', users: ['a', 'b', 'c'] }

test('admin can remove another member', () => {
  assert.deepEqual(canRemoveMember({ group, actorId: 'a', targetId: 'b' }), { ok: true })
})

test('a non-admin member is refused', () => {
  const result = canRemoveMember({ group, actorId: 'b', targetId: 'c' })
  assert.equal(result.ok, false)
  assert.equal(result.status, 403)
})

test('removing yourself is refused and points to Leave group', () => {
  const result = canRemoveMember({ group, actorId: 'a', targetId: 'a' })
  assert.equal(result.status, 400)
  assert.match(result.message, /Leave group/)
})

test('removing someone who is not in the group is a 404', () => {
  assert.equal(canRemoveMember({ group, actorId: 'a', targetId: 'z' }).status, 404)
})

test('a 1:1 chat or missing group is a 404', () => {
  assert.equal(canRemoveMember({ group: { ...group, isGroupChat: false }, actorId: 'a', targetId: 'b' }).status, 404)
  assert.equal(canRemoveMember({ group: null, actorId: 'a', targetId: 'b' }).status, 404)
})

test('populated users and ObjectId-like ids compare as strings', () => {
  const populated = { isGroupChat: true, groupAdmin: { _id: { toString: () => 'a' } }, users: [{ _id: 'a' }, { _id: 'b' }] }
  assert.equal(canRemoveMember({ group: populated, actorId: 'a', targetId: 'b' }).ok, true)
})

test('pickNextAdmin gives the longest remaining member', () => {
  assert.equal(pickNextAdmin({ users: ['a', 'b', 'c'] }, 'a'), 'b') // leaver first
  assert.equal(pickNextAdmin({ users: ['a', 'b', 'c'] }, 'b'), 'a') // leaver in the middle
  assert.equal(pickNextAdmin({ users: ['a', 'b', 'c'] }, 'c'), 'a') // leaver last
})

test('pickNextAdmin with two members and with one', () => {
  assert.equal(pickNextAdmin({ users: ['a', 'b'] }, 'a'), 'b')
  assert.equal(pickNextAdmin({ users: ['a'] }, 'a'), null)
  assert.equal(pickNextAdmin({ users: [] }, 'a'), null)
})
