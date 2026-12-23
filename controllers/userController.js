const fs = require('node:fs/promises')
const User = require('../models/userModel')
const cloudinary = require('../config/cloudinary')
const crypto = require('node:crypto')
const bcrypt = require('bcryptjs')
const { OAuth2Client } = require('google-auth-library')
const { GOOGLE_PLACEHOLDER, issueToken, endSessions } = require('../utils/auth')
const { createGoogleLogin } = require('../utils/googleLogin')
const { deleteAccount } = require('../utils/deleteAccount')

const USERNAME_PATTERN = /^[A-Za-z0-9_.]{3,30}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const BIO_MAX = 160
// Case-insensitive match for uniqueness checks
const CASELESS = { locale: 'en', strength: 2 }
//register
exports.userRegister = async (req, res) => {

  const { username, email, password, } = req.body

  try {
    const existingUser = await User.findOne({ $or: [{ username }, { email }] })
    if (existingUser) {
      res.status(400).json("User already Existing!")

    }
    else {
      const newUser = new User({ username, email, password })
      await newUser.save()
      res.status(200).json({ message: 'User registration Successful!', newUser })
    }

  } catch (err) {
    res.status(500).json("Client error" + err)
  }
}
//login
exports.userLogin = async (req, res) => {
  const { email, password } = req.body
  try {

    const existingUser = typeof email === 'string' && email ? await User.findOne({ email }) : null
    if (existingUser) {
      const matches = typeof password === 'string' && password !== '' && await existingUser.matchPassword(password)
      if (matches && password === GOOGLE_PLACEHOLDER) {
        // Google accounts start with this placeholder; it must not work as a password
        res.status(400).json({ message: 'This account uses Google sign-in' })
      }
      else if (matches) {
        const token = await issueToken(existingUser, req)
        res.status(200).json({ message: 'User Login Successful!', existingUser, token })
      }
      else {
        res.status(400).json('password Mismatch!')
      }
    }
    else {
      res.status(400).json('User not found! Please Register')
    }

  } catch (err) {
    res.status(500).json("Server error" + err)
  }
}

// Google sign-in: only a Google-signed ID token is accepted (see utils/googleLogin.js)
const googleClient = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null

exports.googleLogin = createGoogleLogin({
  clientId: process.env.GOOGLE_CLIENT_ID,
  verify: async (idToken) => {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID })
    return ticket.getPayload()
  },
  findByEmail: (email) => User.findOne({ email }).collation(CASELESS),
  usernameTaken: (username) => User.exists({ username }).collation(CASELESS),
  // New Google accounts keep the shared placeholder password: hasOwnPassword (Settings) relies on it,
  // and userLogin refuses it, so nobody can sign in with it
  createUser: ({ username, email, profile }) => new User({ username, email, profile, password: GOOGLE_PLACEHOLDER, emailVerified: true }).save(),
  issueToken,
  // An account made with this email by password but never verified may belong to a squatter:
  // the verified Google owner takes it over, the squatter's password stops working, and their sessions end
  takeOverUnverified: async (user) => {
    const hash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), await bcrypt.genSalt(10))
    await User.updateOne({ _id: user._id }, { $set: { password: hash, emailVerified: true, passwordChangedAt: new Date() } })
    await endSessions(user._id)
    return User.findById(user._id)
  }
})

if (!process.env.GOOGLE_CLIENT_ID) console.warn('GOOGLE_CLIENT_ID is not set: Google sign-in is disabled')


// selected language
const ONBOARDING_GOALS = ['learn-basics', 'fix-bugs', 'share-projects', 'study-buddy', 'interviews', 'help-others']

exports.addLanguage = async (req, res) => {
  try {
    const userid = req.payload.id;
    const { selectedLanguage } = req.body;

    if (typeof selectedLanguage !== 'string' || !selectedLanguage.trim()) {
      return res.status(400).json({ message: "Select a language!" });
    }

    const changes = { selectedLanguage: selectedLanguage.trim() }
    // optional onboarding goals: known values only, no duplicates
    if (Array.isArray(req.body.goals)) {
      changes.goals = [...new Set(req.body.goals.filter((goal) => ONBOARDING_GOALS.includes(goal)))]
    }

    const user = await User.findByIdAndUpdate(
      userid,
      { $set: changes },
      { new: true }
    );

    res.status(200).json({
      message: "Language updated successfully!",
      selectedLanguage: user.selectedLanguage
    });

  } catch (error) {
    res.status(500).json({ message: 'Server Error', error })
  }
};

//chat
// search User

exports.AllUser = async (req, res) => {
  const userId = req.payload.id

  try {
    const keyword = req.query.search ? {
      $or: [
        { username: { $regex: req.query.search, $options: "i" } },
        { email: { $regex: req.query.search, $options: "i" } }
      ]
    }
      : {};
    const users = await User.find(keyword)
      .find({ _id: { $ne: userId } })
      .select('username profile bio')
    res.status(200).json(users)
  } catch (error) {
    res.status(500).json("Error" + error)
  }
}

//fetch individual user

exports.user = async (req, res) => {
  const userId = req.payload.id
  try {
    const userdata = await User.findById({ _id: userId });
    res.status(200).json(userdata)
  } catch (error) {
    res.status(500).json(error)
  }
}

// Reads one optional text field from a JSON or multipart body. FormData turns a missing
// value into the text "undefined", so treat that like a missing field.
const textField = (body, name) => {
  const value = body?.[name]
  if (value === undefined || value === null || value === 'undefined' || value === 'null') return undefined
  return typeof value === 'string' ? value.trim() : undefined
}

//update user: username, email, bio and an optional photo in the "profile" field
exports.updateUser = async (req, res) => {
  const { id } = req.payload;
  try {
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const username = textField(req.body, 'username');
    const email = textField(req.body, 'email');
    const bio = textField(req.body, 'bio');
    const selectedLanguage = textField(req.body, 'selectedLanguage');
    const changes = {};

    // Only changed fields are checked, so an old username that predates the rules still saves
    if (username !== undefined && username !== user.username) {
      if (!USERNAME_PATTERN.test(username)) {
        return res.status(400).json({ message: 'Username must be 3 to 30 letters, numbers, _ or .', field: 'username' });
      }
      const taken = await User.exists({ _id: { $ne: id }, username }).collation(CASELESS);
      if (taken) return res.status(409).json({ message: 'That username is taken', field: 'username' });
      changes.username = username;
    }

    if (email !== undefined && email.toLowerCase() !== String(user.email).toLowerCase()) {
      if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ message: 'Enter a valid email address', field: 'email' });
      }
      const taken = await User.exists({ _id: { $ne: id }, email }).collation(CASELESS);
      if (taken) return res.status(409).json({ message: 'That email is already in use', field: 'email' });
      changes.email = email;
    }

    if (bio !== undefined && bio !== (user.bio || '')) {
      if (bio.length > BIO_MAX) {
        return res.status(400).json({ message: `Bio can be up to ${BIO_MAX} characters`, field: 'bio' });
      }
      changes.bio = bio;
    }

    // Kept for the profile page, which still sends it
    if (selectedLanguage) changes.selectedLanguage = selectedLanguage;

    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, { resource_type: 'image' });
      changes.profile = result.secure_url;
    }

    const updatedUser = Object.keys(changes).length
      ? await User.findByIdAndUpdate(id, { $set: changes }, { returnDocument: 'after', runValidators: true })
      : user;
    res.status(200).json({ message: 'Updated Successfully', user: updatedUser, updatedUser });
  } catch (error) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'username';
      return res.status(409).json({ message: field === 'email' ? 'That email is already in use' : 'That username is taken', field });
    }
    console.error('updateUser failed:', error);
    res.status(500).json({ message: 'Could not save your profile. Try again.' });
  } finally {
    if (req.file?.path) await fs.unlink(req.file.path).catch(() => {});
  }
};

//admin

exports.AdminProfileController = async (req, res) => {
  const { username, password, bio, profile } = req.body;
  //get email
  const email = req.payload;
  // get role
  const role = req.role;
  // update profile photo
  const uploadedProfile = req.file ? req.file.filename : profile;
  try {
    const updateadmin = await User.findOneAndUpdate(
      { email },
      { username, password, profile: uploadedProfile, bio },
      { new: true }
    );
    await updateadmin.save();
    res.status(200).json({ message: "Updated Successfully", updateadmin });
  } catch (error) {
    res.status(500).json("ERROR" + error);
  }
};

exports.getAdmin = async (req, res) => {
  try {
    const admin = await User.find({ role: "Admin" });
    res.status(200).json(admin);
  } catch (error) {
    res.status(500).json("ERROR" + error);
  }
};

// DELETE /api/user-deleteUser/:id: a user may delete only their own account
exports.deleteOwnUser = async (req, res) => {
  const { id } = req.params
  if (String(id) !== String(req.payload.id)) {
    return res.status(403).json({ message: 'You can only delete your own account' })
  }
  try {
    await deleteAccount(id)
    res.status(200).json({ message: 'User deleted successfully!' })
  } catch (error) {
    console.error('deleteOwnUser failed:', error)
    res.status(500).json({ message: 'Could not delete the account. Try again.' })
  }
}

exports.deleteUser = async(req,res)=>{
  const {id}= req.params

  try {
    const deletedUser = await User.findByIdAndDelete({_id:id},{new:true})
    res.status(200).json({message:"User deleted successfully!",deletedUser})
  } catch (error) {
    res.status(500).json(error)
  }
}