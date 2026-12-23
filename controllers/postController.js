const Post = require('../models/postModel')
const User = require('../models/userModel')
const Comment = require('../models/commentModel')
const mongoose = require('mongoose')
const {
  AttachmentError,
  buildAttachments,
  destroyAttachments,
  destroyUploaded,
  removeTempFiles,
  legacyFields
} = require('../utils/postAttachments')
const Report = require('../models/reportModel')
const Notification = require('../models/notificationModel')
const { notifySafely } = require('./notificationController')
const { isAdmin } = require('../utils/roles')

// Loads the post and confirms the caller may change it: its author, or an admin (role read from the database).
// Sends the error response itself and returns null when the caller may not go on.
const loadOwnedPost = async (req, res) => {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) { res.status(400).json({ message: 'Invalid post id' }); return null }
  const post = await Post.findById(id)
  if (!post) { res.status(404).json({ message: 'Post not found' }); return null }
  if (String(post.userid) !== String(req.payload?.id)) {
    const caller = await User.findById(req.payload?.id).select('role').lean()
    if (!isAdmin(caller?.role)) { res.status(403).json({ message: 'You can only change your own posts' }); return null }
  }
  return post
}

// Tells the author about a new like, once per person and post until they've read it.
// Never fails the like.
const notifyAboutLike = async (post, userId) => {
  try {
    const author = String(post.userid)
    if (author === String(userId)) return
    const postId = String(post._id)
    const alreadyWaiting = await Notification.exists({ recipient: author, sender: userId, type: 'like', isRead: false, 'data.postId': postId })
    if (alreadyWaiting) return
    const liker = await User.findById(userId).select('username').lean()
    const title = (post.title || '').length > 60 ? `${post.title.slice(0, 59)}…` : post.title || ''
    await notifySafely({ recipient: author, sender: userId, type: 'like', title: 'New like', body: `${liker?.username || 'Someone'} liked your post "${title}"`, data: { postId } })
  } catch (error) {
    console.error('Like notification failed:', error.message)
  }
}


//add Post
exports.addPost = async (req, res) => {
  console.log("inside add post");

  console.log(req.body);
  //check added files from form-data
  console.log(req.files);
  try {

    const { language, title, text } = req.body
    const userid = req.payload.id
    const uploadImages = []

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

    // same limit the route gives multer: 3 for Free, 20 for Premium
    const maxFiles = user.isPremium ? 20 : 3
    const { attachments, uploaded } = await buildAttachments({
      files: req.files,
      snippetsRaw: req.body.snippets,
      maxFiles
    })
    const { imageUrl, videoUrl } = legacyFields(attachments)

    console.log(language, title, text, userid, uploadImages);
    try {
      const newPost = new Post({ userid, language, title, text, uploadImages, imageUrl, videoUrl, attachments })
      await newPost.save()
      res.status(200).json({ message: "Post Uploaded Successfully!", newPost })
    } catch (saveError) {
      await destroyUploaded(uploaded)
      throw saveError
    }
  } catch (error) {
    if (error instanceof AttachmentError) {
      return res.status(error.status).json({ message: error.message })
    }
    res.status(402).json("Error" + error)
  } finally {
    removeTempFiles(req.files)
  }
}
//edit post
exports.editPost = async (req, res) => {
  try {
    const { language, title, text } = req.body;
    const { id } = req.params;

    // ownership is checked before any file is uploaded
    if (!(await loadOwnedPost(req, res))) return

    const updateData = { language, title, text };
    let uploaded = []
    let oldAttachments = []

    // only replace attachments if new ones were sent
    const hasNew = (req.files && req.files.length > 0) || req.body.snippets
    if (hasNew) {
      const built = await buildAttachments({
        files: req.files,
        snippetsRaw: req.body.snippets,
        maxFiles: 3 // edit route keeps its existing limit of 3
      })
      uploaded = built.uploaded
      Object.assign(updateData, { attachments: built.attachments }, legacyFields(built.attachments))
      oldAttachments = (await Post.findById(id).select('attachments').lean())?.attachments || []
    }

    let updatePost
    try {
      updatePost = await Post.findByIdAndUpdate(
        id,
        updateData,
        { new: true }
      );
    } catch (saveError) {
      await destroyUploaded(uploaded)
      throw saveError
    }

    // the replaced files are no longer used
    if (oldAttachments.length > 0) await destroyAttachments(oldAttachments)

    res.status(200).json({
      message: "Post updated Successfully!",
      updatePost
    });

  } catch (error) {
    if (error instanceof AttachmentError) {
      return res.status(error.status).json({ message: error.message })
    }
    res.status(500).json(error.message);
  } finally {
    removeTempFiles(req.files)
  }
};

// delete post
exports.deletePost = async(req,res)=>{
  const {id}= req.params
  try {
    if (!(await loadOwnedPost(req, res))) return
    const deletepost = await Post.findByIdAndDelete(id)
    // remove the post's files from cloud storage
    if (deletepost?.attachments?.length) await destroyAttachments(deletepost.attachments)
    res.status(200).json({message:"Post deleted successfully",deletepost})
  } catch (error) {
    res.status(500).json({ message: 'Could not delete the post' })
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
      "userid title text uploadImages imageUrl videoUrl attachments likes likesCount commentsCount createdAt"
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

    if (!mongoose.isValidObjectId(postId)) return res.status(400).json({ message: 'Invalid post id' })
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

    if (!isLiked) await notifyAboutLike(post, userId);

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
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid post ID' })

  try {
      // only the public author fields: this route is open to anyone with the link
      const post = await Post.findOne({ _id: id, status: 'active' }).populate('userid','username profile isPremium')
      if (!post) return res.status(404).json({ message: 'Post not found' })
      const commentsCount = await Comment.countDocuments({ postId: post._id, status: 'active' })
      res.status(200).json({ ...post.toObject(), commentsCount })
  } catch (error) {
    res.status(500).json({ message: 'Could not load this post' })
  }
}