// Centralized error handling so no route ever leaks raw error objects
// (Mongoose/DB/internal stack traces) to the client.

// 404 for unmatched routes.
const notFound = (req, res, next) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
}

// Final error handler. Express 5 forwards rejected async errors here when a
// controller calls next(err). Sensitive details are logged server-side only.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    // Mongoose duplicate key (unique index violation) -> 409 Conflict.
    if (err && err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] || 'field'
        return res.status(409).json({ message: `${field} already exists` })
    }

    // Mongoose validation error -> 400.
    if (err && err.name === 'ValidationError') {
        return res.status(400).json({ message: 'Invalid input data' })
    }

    // Invalid/expired JWT surfaced outside the auth middleware.
    if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
        return res.status(401).json({ message: 'Invalid or expired token' })
    }

    const status = err && err.status ? err.status : 500
    // Log full detail server-side; send a sanitized message to the client.
    console.error('[ERROR]', err && err.stack ? err.stack : err)
    res.status(status).json({ message: err && err.expose ? err.message : 'Something went wrong' })
}

module.exports = { notFound, errorHandler }
