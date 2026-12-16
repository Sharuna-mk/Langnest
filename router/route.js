const express = require('express')
// import controller
const userController = require('../controllers/userController')
const postController = require("../controllers/postController")
const commentController = require('../controllers/commentController')
const chatController = require('../controllers/chatController')
const paymentController = require('../controllers/paymentController')
const User = require('../models/userModel')
const adminController = require('../controllers/adminController')
const messageController = require('../controllers/messageController')
const messageAttachmentMiddleware = require('../middlewares/messageAttachmentMiddleware')

//import middleware
const jwtMiddleware = require("../middlewares/jwtMiddleware")
const multerMiddleware = require("../middlewares/multerMiddleware")
const adminMiddleware = require("../middlewares/adminJwtMiddleware")

const router = express.Router()

// 1. authentication
router.post('/api/register',userController.userRegister)
router.post('/api/login',userController.userLogin)
router.post('/api/google-login',userController.googleLogin)


// 2. selected language
router.put('/api/user/language',jwtMiddleware,userController.addLanguage)


// 3.Post
// multerMiddleware.array('fieldname where image is to be stored',count)
//router.post('/api/addpost',jwtMiddleware,multerMiddleware.array('uploadImages',3),postController.addPost)
//display post
//feed
router.get('/api/feed',jwtMiddleware,postController.getPost)
// user post
router.get('/api/posts',jwtMiddleware,postController.getUserPost)
// report Post
router.post('/api/report',jwtMiddleware,postController.addReport)
// like post
router.put('/api/like',jwtMiddleware,postController.toggleLikePost)
router.get('/api/posts/:postId/comments',jwtMiddleware,commentController.getPostComments)
router.post('/api/posts/:postId/comments',jwtMiddleware,commentController.addPostComment)
// view post
router.get('/api/posts/:id',postController.viewPost)
// edit post
router.put('/api/updatepost/:id',jwtMiddleware,multerMiddleware.array('uploadImages',3),postController.editPost)
//delete post
router.delete('/api/deletepost/:id',jwtMiddleware,postController.deletePost)


// 4.chat
//search user
router.get('/api/user-search',jwtMiddleware,userController.AllUser)
//access chat
router.post('/api/access-chat',jwtMiddleware,chatController.accessChat)
router.get('/api/get-chat',jwtMiddleware,chatController.fetchChat)
router.post('/api/group-chat',jwtMiddleware,chatController.groupChat)
router.put('/api/rename-groupchat',jwtMiddleware,chatController.renameGroup)
router.put('/api/group-chat/:chatId/members',jwtMiddleware,chatController.addGroupMembers)
router.put('/api/chat/:chatId/pin',jwtMiddleware,chatController.setChatPinned)
router.delete('/api/chat/:chatId',jwtMiddleware,chatController.deleteChatForUser)
router.put('/api/chat/:chatId/read',jwtMiddleware,chatController.markChatRead)
router.put('/api/chat/:chatId/pin',jwtMiddleware,chatController.setChatPinned)
router.delete('/api/chat/:chatId',jwtMiddleware,chatController.deleteChatForUser)
router.put('/api/chat/:chatId/read',jwtMiddleware,chatController.markChatRead)


// 5.message
router.post('/api/message', jwtMiddleware, messageAttachmentMiddleware.single('attachment'), messageController.sendMessage)
router.get('/api/message/:chatId', jwtMiddleware, messageController.fetchMessages)
router.delete('/api/message/:messageId', jwtMiddleware, messageController.deleteMessage)
router.put('/api/message/:messageId/reaction', jwtMiddleware, messageController.setMessageReaction)
router.put('/api/message/:messageId/pin', jwtMiddleware, messageController.setMessagePinned)
router.delete('/api/message/:messageId', jwtMiddleware, messageController.deleteMessage)
router.put('/api/message/:messageId/reaction', jwtMiddleware, messageController.setMessageReaction)
router.put('/api/message/:messageId/pin', jwtMiddleware, messageController.setMessagePinned)


// 6.payment
router.post("/api/payment/create-session",jwtMiddleware, paymentController.checkOutSession);
router.post('/api/payment/update-premium', jwtMiddleware, paymentController.updatePremium);
// premium feature
router.post('/api/addpost',jwtMiddleware,
  async (req, res, next) => {
    const user = await User.findById(req.payload.id);
    if(!user){
        return res.status(401).json({ message: "User not found" });
    }
    const maxFiles = user.isPremium ? 20 : 3; // premium can upload more
    multerMiddleware.array('uploadImages', maxFiles)(req, res, next);
  },
  postController.addPost
);


// 7.user profile update
//fetch user detatils
router.get('/api/userData',jwtMiddleware,userController.user)
router.put('/api/updateData',jwtMiddleware,multerMiddleware.single("profile"),userController.updateUser)
router.delete("/api/user-deleteUser/:id",jwtMiddleware,userController.deleteUser)


// 6.admin
router.get("/api/get-admin", adminMiddleware, userController.getAdmin);
// fetch all user
router.get("/api/allUser",adminMiddleware,adminController.findUser)
//get all reports
router.get("/api/allReports",adminMiddleware,adminController.getallReports)
//ignore Report
router.put("/api/ignoreReport",adminMiddleware,adminController.ignoreReport)
//delete report
router.delete("/api/deleteReport/:id",adminMiddleware,adminController.deleteReport)
//userList
router.get("/api/userList",adminMiddleware,adminController.searchUser)
//delete user
router.delete("/api/admin-deleteUser/:id",adminMiddleware,userController.deleteUser)
//update admin
router.put('/api/updateAdmin',adminMiddleware,multerMiddleware.single("profile"),adminController.updateAdmin)
router.get('/api/getAdmin',adminMiddleware,adminController.getAdmin)

//chart
router.get('/api/chart-language',adminMiddleware,adminController.pieChartData)//pie-chart
router.get('/api/chart-premium',adminMiddleware,adminController.lineChartData)//line chart

module.exports = router
