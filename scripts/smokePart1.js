// DB-free smoke checks: bad input must be rejected before any database call
process.env.PAYMENT_KEY = process.env.PAYMENT_KEY || 'sk_test_x'
const assert = require('node:assert')
const post = require('../controllers/postController')
const user = require('../controllers/userController')
const res = () => { const r = { code: 0 }; r.status = c => { r.code = c; return r }; r.json = b => { r.body = b; return r }; return r }
;(async () => {
  let r = res(); await post.editPost({ params: { id: 'nope' }, body: {}, payload: { id: 'x' } }, r); assert.equal(r.code, 400)
  r = res(); await post.deletePost({ params: { id: '{$ne:1}' }, payload: { id: 'x' } }, r); assert.equal(r.code, 400)
  r = res(); await post.toggleLikePost({ body: { postId: { $ne: null } }, payload: { id: 'x' } }, r); assert.equal(r.code, 400)
  r = res(); await user.googleLogin({ body: { credential: { $ne: null } } }, r); assert.equal(r.code, 400)
  require('../router/route.js')
  console.log('part 1 smoke ok'); process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
