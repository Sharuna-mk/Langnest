// Run with: npm run test:connection-list
const test = require('node:test')
const assert = require('node:assert')
const { otherUserId, orderedOtherIds, pageOf, toConnectionPerson, PAGE_SIZE } = require('../utils/connectionList')

const link = (requester, recipient) => ({ requester, recipient })

test('otherUserId returns the other side whichever way the request went', () => {
  assert.equal(otherUserId(link('a', 'b'), 'a'), 'b')
  assert.equal(otherUserId(link('b', 'a'), 'a'), 'b')
})

test('orderedOtherIds keeps order, drops repeats and hidden people', () => {
  const connections = [link('a', 'b'), link('c', 'a'), link('a', 'b'), link('a', 'd')]
  assert.deepEqual(orderedOtherIds(connections, 'a'), ['b', 'c', 'd'])
  assert.deepEqual(orderedOtherIds(connections, 'a', new Set(['c'])), ['b', 'd'])
})

test('orderedOtherIds never lists the user themself', () => {
  assert.deepEqual(orderedOtherIds([link('a', 'a')], 'a'), [])
})

test('ObjectId-like values are compared as strings', () => {
  const id = (value) => ({ toString: () => value })
  assert.deepEqual(orderedOtherIds([link(id('a'), id('b'))], id('a')), ['b'])
})

test('pageOf slices pages and reports whether more remain', () => {
  const items = Array.from({ length: 65 }, (_, index) => index)
  const first = pageOf(items, 1)
  assert.equal(first.items.length, PAGE_SIZE)
  assert.equal(first.hasMore, true)
  const last = pageOf(items, 3)
  assert.deepEqual(last.items, items.slice(60))
  assert.equal(last.hasMore, false)
  assert.deepEqual(pageOf(items, 9).items, [])
})

test('pageOf treats bad page numbers as page 1', () => {
  assert.equal(pageOf([1, 2, 3], 'abc').page, 1)
  assert.equal(pageOf([1, 2, 3], -4).page, 1)
  assert.equal(pageOf([1, 2, 3], 0).page, 1)
})

test('toConnectionPerson exposes public fields only', () => {
  const person = toConnectionPerson({ _id: '1', username: 'u', profile: undefined, selectedLanguage: 'python', email: 'x@y.z', password: 'h' })
  assert.deepEqual(person, { _id: '1', username: 'u', profile: '', selectedLanguage: 'python' })
})
