const mongoose = require('mongoose')

// One signed-in device. Its id travels in the JWT as `sid`, so ending the session ends the token.
const sessionSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    userAgent: {
        type: String,
        default: '',
        maxlength: 300
    },
    ip: {
        type: String,
        default: ''
    },
    lastSeenAt: {
        type: Date,
        default: Date.now
    },
    revokedAt: {
        type: Date,
        default: null
    }
}, { timestamps: true })

sessionSchema.index({ user: 1 })

module.exports = mongoose.model('Session', sessionSchema)
