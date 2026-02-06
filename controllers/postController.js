const Post = require('../models/postModel')
const User = require('../models/userModel')
const cloudinary = require('../config/cloudinary')
const Report = require('../models/reportModel')


//add Post
exports.addPost = async (req, res) => {
  console.log("inside add post");

  console.log(req.body);
  //check added files from form-data
  console.log(req.files);
  try {

    const { language, title, text } = req.body
    const userid = req.payload.id
    const imageUrl = []
    const uploadImages =[]
    const videoUrl =null

    const user = await User.findById(userid)
    if (!user) {
    return res.status(404).json({ message: "User not found" });
}
    if (!user.isPremium) {
      const postCount = await Post.countDocuments({ userid });
      if (postCount >= 3) {
        return res.status(403).json({
          message: "Free users can create only 3 posts. Upgrade to continue."
        });
      }
    }

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await cloudinary.uploader.upload(file.path, {
          resource_type: file.mimetype.startsWith("video") ? "video" : "image"
        })

        if (file.mimetype.startsWith("image")) {
          imageUrl.push(result.secure_url)
        } else {
          videoUrl = result.secure_url
        }
      }
    }
    if (imageUrl.length > 0 && videoUrl) {
      return res.status(400).json({
        message: "Post can contain either images or a video"
      });
    }

    console.log(language, title, text, userid, uploadImages);
    const newPost = new Post({ userid, language, title, text,uploadImages,imageUrl,videoUrl })
    await newPost.save()
    res.status(200).json({ message: "Post Uploaded Successfully!", newPost })
  } catch (error) {
    res.status(402).json("Error" + error)
  }
}
//edit post
exports.editPost = async (req, res) => {
  try {
    const { language, title, text } = req.body;
    const { id } = req.params;

    const imageUrl = [];
    let videoUrl = null;

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await cloudinary.uploader.upload(file.path, {
          resource_type: file.mimetype.startsWith("video") ? "video" : "image"
        });

        if (file.mimetype.startsWith("image")) {
          imageUrl.push(result.secure_url);
        } else {
          videoUrl = result.secure_url;
        }
      }
    }

    if (imageUrl.length > 0 && videoUrl) {
      return res.status(400).json({
        message: "Post can contain either images or a video"
      });
    }

    const updateData = { language, title, text };

    // only update arrays if provided
    if (imageUrl.length > 0) updateData.imageUrl = imageUrl;
    if (videoUrl) updateData.videoUrl = videoUrl;

    const updatePost = await Post.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    res.status(200).json({
      message: "Post updated Successfully!",
      updatePost
    });

  } catch (error) {
    res.status(500).json(error.message);
  }
};

// delete post
exports.deletePost = async(req,res)=>{
  const {id}= req.params
  try {
    const deletepost = await Post.findByIdAndDelete({_id:id})
    res.status(200).json({message:"Post deleted successfully",deletepost})
  } catch (error) {
    res.status(402).json(error)
  }
}

//feed
exports.getPost = async (req, res, next) => {
  try {
    const searchKey = req.query.search?.trim()

    const userId = req.payload?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const language = (user.selectedLanguage || "javascript").toLowerCase();
    console.log(language);
    

    const query = {};

    if (language) {
      query.language = language;
    }

    if (searchKey  && searchKey.length > 0) {
      query.title = { $regex: searchKey, $options: "i" };
    }

    const postData = await Post.find(
      query,
      "userid title text uploadImages imageUrl videoUrl likes likesCount commentsCount createdAt"
    )
      .populate("userid", "username profile isPremium")
      .sort({ createdAt: -1 });

    res.status(200).json(postData);

  } catch (error) {
    res.status(500).json("Error" + error)
  }
};

// user profile
exports.getUserPost = async (req, res) => {
 
  
  try {
       const id = req.payload.id;
    const posts = await Post.find({userid:id}).populate('userid','username profile')
 
    res.status(200).json(posts);
     

  } catch (error) {
    res.status(500).json("Error" + error)
  }
}

// post -Report

//save post Report

exports.addReport = async(req,res)=>{
  const{postId,reportedUserId,reason} = req.body
  const reporterId = req.payload.id

  try {
    const newReport = new Report({postId,reportedUserId,reporterId,reason})
    await newReport.save()
    res.status(200).json({message:"Report submitted successfully!",newReport})
  } catch (error) {
     res.status(500).json("Error" + error)
  }
}

exports.toggleLikePost = async (req, res) => {
  try {
    const { postId } = req.body;
    const userId = req.payload.id; 

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const isLiked = post.likes.some(
      id => id.toString() === userId
    );

    const updateQuery = isLiked
      ? { $pull: { likes: userId } }   
      : { $addToSet: { likes: userId } }; 
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      updateQuery,
      { new: true }
    );

    res.status(200).json({
      postId,
      isLiked: !isLiked,
      likesCount: updatedPost.likes.length
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//view single post
exports.viewPost = async(req,res)=>{
  const {id} = req.params

  try {
      const post = await Post.findById({_id:id}).populate('userid','-password')
      res.status(200).json(post)
  } catch (error) {
    res.status(500).json(error)
  }
}