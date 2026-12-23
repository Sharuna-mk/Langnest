// Run with: npm run test:password-reset
const test = require('node:test')
const assert = require('node:assert')
const { createResetToken, hashToken, isTokenUsable, TOKEN_LIFETIME_MS } = require('../utils/passwordReset')
const { passwordProblem } = require('../utils/passwordRules')

test('the stored hash is not the token, and matches hashToken', () => {
  const { token, hash } = createResetToken()
  assert.notEqual(hash, token)
  assert.equal(hash, hashToken(token))
  assert.match(token, /^[0-9a-f]{64}$/)
})

test('every token is different', () => {
  assert.notEqual(createResetToken().token, createResetToken().token)
})

test('a token lasts 60 minutes', () => {
  const now = 1_000_000
  assert.equal(TOKEN_LIFETIME_MS, 60 * 60 * 1000)
  assert.equal(createResetToken(now).expiresAt.getTime(), now + 60 * 60 * 1000)
})

test('the right token works until it expires', () => {
  const now = Date.now()
  const { token, hash, expiresAt } = createResetToken(now)
  assert.equal(isTokenUsable(hash, expiresAt, token, now), true)
  assert.equal(isTokenUsable(hash, expiresAt, token, now + TOKEN_LIFETIME_MS - 1), true)
  assert.equal(isTokenUsable(hash, expiresAt, token, now + TOKEN_LIFETIME_MS), false)
})

test('a wrong token is refused', () => {
  const { hash, expiresAt } = createResetToken()
  assert.equal(isTokenUsable(hash, expiresAt, createResetToken().token), false)
})

test('missing stored values are refused', () => {
  const { token, hash, expiresAt } = createResetToken()
  assert.equal(isTokenUsable(undefined, expiresAt, token), false)
  assert.equal(isTokenUsable(hash, undefined, token), false)
  assert.equal(isTokenUsable('', expiresAt, token), false)
})

test('non-string, empty and odd-length input is refused without throwing', () => {
  const { hash, expiresAt } = createResetToken()
  for (const bad of [undefined, null, 123, {}, [], '']) {
    assert.equal(isTokenUsable(hash, expiresAt, bad), false)
  }
  assert.equal(isTokenUsable('abc', expiresAt, 'x'), false) // stored hash with the wrong length
  assert.equal(isTokenUsable('zz'.repeat(32), expiresAt, 'x'), false) // not hex
})

test('password rules are the Settings rules', () => {
  assert.notEqual(passwordProblem('short1A'), '')
  assert.notEqual(passwordProblem('alllowercase1'), '')
  assert.notEqual(passwordProblem('NoNumbersHere'), '')
  assert.notEqual(passwordProblem(undefined), '')
  assert.equal(passwordProblem('Goodpass1'), '')
})
