// Run with: npm run test:google-login
const test = require('node:test')
const assert = require('node:assert')
const { createGoogleLogin, usernameFromName } = require('../utils/googleLogin')

const makeRes = () => {
  const res = { statusCode: 0, body: null }
  res.status = (code) => { res.statusCode = code; return res }
  res.json = (body) => { res.body = body; return res }
  return res
}

const goodPayload = { email: 'Ada@Example.com', email_verified: true, name: 'Ada Lovelace', picture: 'https://x/y.png' }

const deps = (over = {}) => ({
  clientId: 'client-id',
  verify: async () => goodPayload,
  findByEmail: async () => null,
  usernameTaken: async () => false,
  createUser: async (data) => ({ _id: 'new1', ...data }),
  issueToken: async () => 'token-123',
  ...over
})

const run = async (body, over) => {
  const res = makeRes()
  await createGoogleLogin(deps(over))({ body }, res)
  return res
}

test('a missing credential is a 400', async () => {
  assert.equal((await run({})).statusCode, 400)
  assert.equal((await run(undefined)).statusCode, 400)
  assert.equal((await run({ credential: '' })).statusCode, 400)
})

test('an object credential (operator injection) is a 400 and never reaches the verifier', async () => {
  let called = false
  const res = await run({ credential: { $ne: null } }, { verify: async () => { called = true; return goodPayload } })
  assert.equal(res.statusCode, 400)
  assert.equal(called, false)
})

test('the old body (email in the request) is ignored: no credential means no sign-in', async () => {
  const res = await run({ email: 'admin@example.com', username: 'x', password: 'googleUser' })
  assert.equal(res.statusCode, 400)
})

test('a verifier that throws is a 401', async () => {
  const res = await run({ credential: 'bad' }, { verify: async () => { throw new Error('bad signature') } })
  assert.equal(res.statusCode, 401)
})

test('an unverified Google email is a 401', async () => {
  const res = await run({ credential: 'c' }, { verify: async () => ({ ...goodPayload, email_verified: false }) })
  assert.equal(res.statusCode, 401)
})

test('a missing client id turns Google sign-in off with a 500', async () => {
  const res = await run({ credential: 'c' }, { clientId: '' })
  assert.equal(res.statusCode, 500)
})

test('a new user is created from the VERIFIED payload, email lower-cased', async () => {
  let created
  const res = await run({ credential: 'c', email: 'attacker@evil.com' }, { createUser: async (data) => { created = data; return { _id: 'n', ...data } } })
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.token, 'token-123')
  assert.equal(created.email, 'ada@example.com')
  assert.equal(created.username, 'Ada_Lovelace')
})

test('a taken username gets a numeric suffix', async () => {
  let created
  let first = true
  await run({ credential: 'c' }, {
    usernameTaken: async () => { const taken = first; first = false; return taken },
    createUser: async (data) => { created = data; return { _id: 'n', ...data } }
  })
  assert.match(created.username, /^Ada_Lovelace_\d{4}$/)
})

test('an existing user signs in', async () => {
  const res = await run({ credential: 'c' }, { findByEmail: async () => ({ _id: 'u1', email: 'ada@example.com' }) })
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.existingUser._id, 'u1')
})

test('a suspended user is refused', async () => {
  const res = await run({ credential: 'c' }, { findByEmail: async () => ({ _id: 'u1', isSuspended: true }) })
  assert.equal(res.statusCode, 403)
})

test('an unverified password account is taken over by the verified Google owner', async () => {
  let tookOver = false
  const res = await run({ credential: 'c' }, {
    findByEmail: async () => ({ _id: 'u1', emailVerified: false }),
    takeOverUnverified: async (user) => { tookOver = true; return { ...user, emailVerified: true } }
  })
  assert.equal(tookOver, true)
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.existingUser.emailVerified, true)
})

test('accounts with no emailVerified field (older accounts) are not treated as unverified', async () => {
  let tookOver = false
  await run({ credential: 'c' }, {
    findByEmail: async () => ({ _id: 'u1' }),
    takeOverUnverified: async (user) => { tookOver = true; return user }
  })
  assert.equal(tookOver, false)
})

test('usernameFromName keeps names inside the username rules', () => {
  assert.equal(usernameFromName('Zoë Ünal!', 'z@x.com'), 'Zo_nal_')
  assert.equal(usernameFromName('', 'bob@x.com'), 'bob')
  assert.equal(usernameFromName('Al', 'a@x.com').length >= 3, true)
  assert.equal(usernameFromName('x'.repeat(80), 'a@x.com').length, 30)
})
