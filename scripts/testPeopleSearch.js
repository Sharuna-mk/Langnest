// Run with: npm run test:people-search
const test = require('node:test')
const assert = require('node:assert')
const { escapeRegex, normalizeQuery, cleanBio, toPerson, rankPeople, MAX_RESULTS } = require('../utils/peopleSearch')

const person = (username, selectedLanguage = 'python') => ({ _id: username, username, selectedLanguage })

test('escapeRegex escapes every special character', () => {
  const special = '.*+?()[]{}|\\^$'
  const pattern = new RegExp(`^${escapeRegex(special)}$`)
  assert.ok(pattern.test(special))
  // a bare "(" would throw if it were not escaped
  assert.doesNotThrow(() => new RegExp(escapeRegex('(')))
  assert.doesNotThrow(() => new RegExp(escapeRegex('a+')))
  // the dot must stay a dot, not match any character
  assert.strictEqual(new RegExp(escapeRegex('a.b')).test('axb'), false)
})

test('normalizeQuery trims and cuts to 50 characters', () => {
  assert.strictEqual(normalizeQuery('  ali  '), 'ali')
  assert.strictEqual(normalizeQuery('x'.repeat(80)).length, 50)
  assert.strictEqual(normalizeQuery(undefined), '')
})

test('cleanBio drops "undefined" and "null" text', () => {
  assert.strictEqual(cleanBio('undefined'), '')
  assert.strictEqual(cleanBio('null'), '')
  assert.strictEqual(cleanBio(undefined), '')
  assert.strictEqual(cleanBio(' hello '), 'hello')
})

test('toPerson returns only the public fields', () => {
  const result = toPerson({ _id: 1, username: 'a', email: 'a@x.com', password: 'secret', bio: 'null', isPremium: 1 })
  assert.deepStrictEqual(Object.keys(result).sort(), ['_id', 'bio', 'isPremium', 'profile', 'selectedLanguage', 'username'])
  assert.strictEqual(result.bio, '')
  assert.strictEqual(result.isPremium, true)
})

test('same language comes first, then starts-with, then alphabetical', () => {
  const people = [
    person('zoe_ali', 'javascript'),
    person('bali', 'python'),
    person('alice', 'python'),
    person('alina', 'javascript'),
    person('ali', 'python'),
    person('malik', 'javascript')
  ]
  const names = rankPeople(people, 'ali', 'javascript').map((item) => item.username)
  // javascript first: starts-with (alina) then contains (malik, zoe_ali); then python: ali, alice, bali
  assert.deepStrictEqual(names, ['alina', 'malik', 'zoe_ali', 'ali', 'alice', 'bali'])
})

test('ranking ignores case and works with no language set', () => {
  const people = [person('Bob'), person('anna'), person('Anders')]
  assert.deepStrictEqual(rankPeople(people, 'an', '').map((item) => item.username), ['Anders', 'anna', 'Bob'])
})

test('returns at most 20 people', () => {
  const people = Array.from({ length: 50 }, (_, index) => person(`user${String(index).padStart(2, '0')}`))
  assert.strictEqual(rankPeople(people, 'user', 'python').length, MAX_RESULTS)
  assert.strictEqual(MAX_RESULTS, 20)
})
