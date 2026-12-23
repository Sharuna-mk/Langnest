const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true
    },
    bio: {
        type: String,
        required: false
    },
    profile: {
        type: String,
        required: false
    },
    selectedLanguage: {
        type: String,
        required: false
    },
    // what the member said they are here for (onboarding), shown nowhere yet: used to suggest people and posts
    goals: {
        type: [String],
        default: undefined
    },
    role: {
        type: String,
        enum: ['user', 'Admin'],
        required: false,
        default: "user"
    },
    // Set explicitly when an account is created. No default on purpose: accounts that predate this
    // field have none, and only an explicit false means "not verified yet".
    emailVerified: {
        type: Boolean
    },
    emailVerifyToken: {
        type: String,
        select: false,
        index: true
    },
    emailVerifyExpires: {
        type: Date,
        select: false
    },
    isSuspended: {
        type: Boolean,
        default: false
    },
    suspendedAt: {
        type: Date
    },
    isPremium: {
        type: Boolean,
        default: false
    },
    premiumSince: {
        type: Date,
        required: false
    },
    // Daily bug. Change these only with updateOne/findOneAndUpdate (see controllers/dailyBugController.js).
    bugStreak: {
        type: Number,
        default: 0
    },
    bugBestStreak: {
        type: Number,
        default: 0
    },
    bugSolvedCount: {
        type: Number,
        default: 0
    },
    // YYYY-MM-DD of the last solved puzzle
    bugLastSolvedDay: {
        type: String,
        required: false
    },
    // In-app notification preferences (Settings > Notifications)
    notifyComments: {
        type: Boolean,
        default: true
    },
    notifyReplies: {
        type: Boolean,
        default: true
    },
    notifyLikes: {
        type: Boolean,
        default: true
    },
    // Tokens issued before this moment are no longer accepted
    passwordChangedAt: {
        type: Date,
        required: false
    },
    // Forgot password: the SHA-256 hash of the emailed link token, never the token itself
    resetPasswordToken: {
        type: String,
        select: false,
        index: true
    },
    resetPasswordExpires: {
        type: Date,
        select: false
    }


},{ timestamps: true })

// Never send the password hash to a client, whichever way a user is serialised.
// Older profile forms saved a missing bio as the text "undefined"; send that as empty.
const hideSecrets = (doc, ret) => {
    delete ret.password
    if (ret.bio === 'undefined' || ret.bio === 'null') ret.bio = ''
    return ret
}
// Case-insensitive lookups (sign-in, duplicate checks) can use these instead of scanning the collection
userSchema.index({ email: 1 }, { name: 'email_ci', collation: { locale: 'en', strength: 2 } })
userSchema.index({ username: 1 }, { name: 'username_ci', collation: { locale: 'en', strength: 2 } })

userSchema.set('toJSON', { transform: hideSecrets })
userSchema.set('toObject', { transform: hideSecrets })

userSchema.methods.matchPassword = async function (enteredPassword) {
    if (typeof enteredPassword !== 'string' || !this.password) return false
    try {
        return await bcrypt.compare(enteredPassword, this.password)
    } catch {
        // Not a bcrypt hash
        return false
    }
}

userSchema.pre("save", async function (next) {
    //is password is not changed go to next
    if (!this.isModified("password")) {
        next()
    }
    // A salt is a random string added to a password before hashing.
    const salt = await bcrypt.genSalt(10);
    //to hash password 
    this.password = await bcrypt.hash(this.password, salt)
})

module.exports = mongoose.model('User', userSchema)