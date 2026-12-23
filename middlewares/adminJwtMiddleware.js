const { verifyToken } = require('../utils/auth')

const adminJwtMiddleware = async (req, res, next) => {
  const authorization = req.headers.authorization || ''
  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' })
  }

  let payload
  try {
    payload = await verifyToken(authorization.slice(7))
  } catch (error) {
    if (error.status === 401) return res.status(401).json({ message: error.message })
    console.error('Admin token check failed:', error)
    return res.status(500).json({ message: 'Could not check your sign-in. Try again.' })
  }

  req.payload = payload
  req.role = payload.role
  if (payload.role !== 'Admin') {
    return res.status(403).json({ message: 'Authorization failed... Only for Admin' })
  }
  next()
}

module.exports = adminJwtMiddleware
