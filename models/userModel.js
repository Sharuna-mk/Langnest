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
    role: {
        type: String,
        required: false,
        default: "user"
    },
    isPremium: {
        type: Boolean,
        default: false
    },
    premiumSince: {
        type: Date,
        required: false
    }
    

},{ timestamps: true })
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(this.password, enteredPassword)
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