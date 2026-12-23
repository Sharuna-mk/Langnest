const Report = require('../models/reportModel')
const Post = require('../models/postModel')
const mongoose = require("mongoose")
const User = require('../models/userModel')
const cloudinary = require('../config/cloudinary')

exports.getallReports = async (req, res) => {
  try {
    const reportsCount = await Report.aggregate([
      // Join users
      {
        $lookup: {
          from: "users",
          localField: "reportedUserId",
          foreignField: "_id",
          as: "reportedUser"
        }
      },

      // Convert array to object and to make unique
      {
        $unwind: {
          path: "$reportedUser",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $match: { status: "pending" }
      },
      // Group per post
      {
        $group: {

          _id: "$postId",
          reportCount: { $sum: 1 },
          reasons: { $addToSet: "$reason" },
          username: { $first: "$reportedUser.username" },
          email: { $first: "$reportedUser.email" }
        }
      },
      {
        $sort: { reportCount: -1 }
      }
    ])

    res.status(200).json({ reportsCount })
  } catch (error) {
    res.status(500).json(error)
  }
}

//remove report
exports.ignoreReport = async (req, res) => {
  const { postId } = req.body

  try {
    const ignoreReport = await Report.updateMany({ postId, status: "pending" },
      { $set: { status: "ignored" } }
    )

    res.status(200).json({ message: "Report ignored Successfully", ignoreReport })
  } catch (error) {
    res.status(500).json(error)
  }
}

//delete Post
exports.deleteReport = async (req, res) => {
  const { id } = req.params

  try {
    const objectPostId = new mongoose.Types.ObjectId(id)
    const deleteReport = await Report.updateMany(
      { postId: objectPostId },
      { $set: { status: "action_taken" } }
    )
    const deletePost = await Post.findByIdAndDelete(id)


    res.status(200).json({
      message: "Post deleted and reports resolved", deletePost, deleteReport
    })
  } catch (error) {
    res.status(500).json(error)
  }
}


//fetch admin data

exports.getAdmin = async (req, res) => {
  role = req.role
  try {
    const admin = await User.findOne({ role: { $eq: "Admin" } }).select('username password bio profile')
    res.status(200).json(admin)
  } catch (error) {
    res.status(500).json(error)
  }
}

//update admin

exports.updateAdmin = async (req, res) => {
  const { username, bio, profile, password } = req.body;
  const { id } = req.payload
  let profileUrl = profile;
  console.log(username, profile, bio);

  try {

    // If new image uploaded
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        resource_type: "image",
      });
      profileUrl = result.secure_url;
    }
    console.log(profileUrl);


    const updatedAdmin = await User.findByIdAndUpdate(id,
      {
        username,
        password,
        bio,
        profile: profileUrl,
      },
      { new: true }
    );
    res.status(200).json({ message: "Updated Successfully", updatedAdmin });
  } catch (error) {
    console.error('updateAdmin failed:', error);
    res.status(500).json({ message: 'Could not update the profile' });
  } finally {
    // the upload was only staged on disk; Cloudinary holds the real copy
    if (req.file?.path) require('fs').unlink(req.file.path, () => {});
  }
};


//search User - userlist
exports.searchUser = async (req, res) => {
  //const userId = req.payload.id
  const search = req.query.search

  try {
    const query = {
      $or: [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } }
      ],
      role: { $ne: "Admin" }
    }
    const users = await User.find(query).select('email username isPremium createdAt selectedLanguage')
    res.status(200).json(users)
  } catch (error) {
    res.status(500).json("Error" + error)
  }
}

//fetch all user

exports.findUser = async (req, res) => {

  try {
    const user = await User.find({ role: { $ne: 'Admin' } });
    const premiumUser = await User.countDocuments({ isPremium: true })
    const userCount = user.length
    res.status(200).json({ message: 'user data fetched!', user, userCount, premiumUser })
  } catch (error) {
    res.status(500).json(error)
  }
}


//chart - pie chart

exports.pieChartData = async (req, res) => {
  try {
    const data = await User.aggregate([
      {
        $match: {
          selectedLanguage: { $ne: null }
        }
      },
      {
        $group: {
          _id: "$selectedLanguage",
          count: { $sum: 1 }
        }
      }
    ])
    res.status(200).json(data)
  } catch (error) {
    res.status(500).json(error)
  }
}

// chart - line chart

exports.lineChartData = async(req,res)=>{
  try {
    const premiumdata = await User.aggregate([
      {
        $match:{createdAt:{$ne:null}}
      },
      {
        $group:{
          _id:{
            year:{$year:"$createdAt"},
            month:{$month:"$createdAt"}
          },
          users:{$sum:1}
        }
      },
      {
        $sort:{
            "_id.year": 1,
          "_id.month": 1
        }
      }
    ]) 
    res.status(200).json(premiumdata)    
  } catch (error) {
     res.status(500).json(error)
  }
}