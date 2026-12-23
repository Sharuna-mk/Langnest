const { verifyToken } = require('../utils/auth')

const jwtMiddleware = async (req, res, next) => {
    const authorization = req.headers.authorization || ''
    if (!authorization.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Authentication required' })
    }

    const token = authorization.slice(7)
    try {
        req.payload = await verifyToken(token)
    } catch (error) {
        if (error.status === 401) return res.status(401).json({ message: error.message })
        console.error('Token check failed:', error)
        return res.status(500).json({ message: 'Could not check your sign-in. Try again.' })
    }
    next()
}

module.exports = jwtMiddleware
