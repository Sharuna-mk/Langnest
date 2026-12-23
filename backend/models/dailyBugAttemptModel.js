const mongoose = require('mongoose')

// One row per user per day. It is created on the user's first guess and fixes that day's
// puzzle, so changing language later the same day doesn't change it.
const dailyBugAttemptSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // YYYY-MM-DD in the Daily bug time zone (DAILY_BUG_TIMEZONE)
    day: {
        type: String,
        required: true,
        match: /^\d{4}-\d{2}-\d{2}$/
    },
    language: {
        type: String,
        required: true
    },
    bugId: {
        type: String,
        required: true
    },
    wrongLines: {
        type: [Number],
        default: []
    },
    // null while playing, 'found' when solved, 'shown' when the answer was revealed
    result: {
        type: String,
        enum: ['found', 'shown', null],
        default: null
    },
    finishedAt: {
        type: Date
    }
}, { timestamps: true })

dailyBugAttemptSchema.index({ user: 1, day: 1 }, { unique: true })

module.exports = mongoose.model('DailyBugAttempt', dailyBugAttemptSchema)
