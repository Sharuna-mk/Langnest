const User = require('../models/userModel')
const jwt = require('jsonwebtoken')
const cloudinary = require('../config/cloudinary')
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
  console.log(req.body);
  const { username, email, password } = req.body
  try {

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      if (existingUser.matchPassword(password) && password) {
        console.log(existingUser._id);

        const token = jwt.sign({ id: existingUser._id, userMail: existingUser.email, role: existingUser.role }, process.env.JWTKEY)
        console.log("generated token" + token);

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

exports.googleLogin = async (req, res) => {
  const { username, email, password, } = req.body
  try {
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      const token = jwt.sign({ id: existingUser._id, userMail: existingUser.email, role: existingUser.role }, process.env.JWTKEY)
      console.log("generated token" + token);
      res.status(200).json({ existingUser, token })
    }
    else {
      const newUser = new User({ username, email, password, })
      await newUser.save()
      const token = jwt.sign({ id: newUser._id, userMail: newUser.email, role: newUser.role }, process.env.JWTKEY)
      console.log("generated token" + token);
      res.status(200).json({ newUser, token })

    }

  } catch (error) {
    res.status(500).json('Server Error' + error)
  }

}


// selected language

exports.addLanguage = async (req, res) => {
  try {
    const userid = req.payload.id;
    const { selectedLanguage } = req.body;

    if (!selectedLanguage) {
      return res.status(400).json({ message: "Select a language!" });
    }

    const user = await User.findByIdAndUpdate(
      userid,
      { selectedLanguage },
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

//update user
exports.updateUser = async (req, res) => {
  const { username, profile, selectedLanguage, bio,email } = req.body;
  const { id } = req.payload;
  let profileUrl = profile;
  try {

 if(username || email){
  const existingusername = await User.findOne({_id:{$ne:id},
   $or: [
      { username },
      { email }
    ]
  })
  if(existingusername){
   return res.status(400).json({message:"user already existing"})
  }
 }
// if(email){
//  const existingEmail = await User.findOne({email,_id:{$ne:id}})
//  if(existingEmail){
//    res.status(400).json({message:"userEmail already existing"})
//  }
// }
 

    // If new image uploaded
  if (req.file) {
  const result = await cloudinary.uploader.upload(req.file.path, {
    resource_type: "image",
  });
  profileUrl = result.secure_url;
}

    console.log("JWT EMAIL:", req.payload.id);

    const updatedUser = await User.findByIdAndUpdate(id,
      {
        username,
        bio,
        selectedLanguage,
        profile: profileUrl,
      },
      { new: true }
    );
    res.status(200).json({ message: "Updated Successfully", updatedUser });
  } catch (error) {
    res.status(500).json(error);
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

exports.deleteUser = async(req,res)=>{
  const {id}= req.params

  try {
    const deletedUser = await User.findByIdAndDelete({_id:id},{new:true})
    res.status(200).json({message:"User deleted successfully!",deletedUser})
  } catch (error) {
    res.status(500).json(error)
  }
}