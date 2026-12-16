const jwt = require('jsonwebtoken')

const jwtMiddleware = (req, res, next) => {
    const authorization = req.headers.authorization || ''
    if (!authorization.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Authentication required' })
    }

    const token = authorization.slice(7)
    try {

        const jwtVerification = jwt.verify(token, process.env.JWTKEY)
        req.payload = jwtVerification
        next()


    } catch (error) {
        return res.status(401).json({ message: 'Authentication failed' })
    }



}

module.exports = jwtMiddleware