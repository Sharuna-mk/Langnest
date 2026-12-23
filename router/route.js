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
const dailyBugController = require('../controllers/dailyBugController')
const settingsController = require('../controllers/settingsController')
const notificationController = require('../controllers/notificationController')
const profilePhotoMiddleware = require('../middlewares/profilePhotoMiddleware')
const publicProfileController = require('../controllers/publicProfileController')
const peopleSearchController = require('../controllers/peopleSearchController')
const blockController = require('../controllers/blockController')
const passwordResetController = require('../controllers/passwordResetController')

//import middleware
const jwtMiddleware = require("../middlewares/jwtMiddleware")
const multerMiddleware = require("../middlewares/multerMiddleware")
const postUploadMiddleware = require("../middlewares/postUploadMiddleware")
const adminMiddleware = require("../middlewares/adminJwtMiddleware")
const { authLimiter } = require('../middlewares/rateLimiter')

const router = express.Router()

// people search for the feed search box (all languages, same language first)
router.get('/api/people-search', jwtMiddleware, peopleSearchController.searchPeople)

// forgot password (signed out, so no jwtMiddleware)
router.post('/api/forgot-password', authLimiter, passwordResetController.forgotPassword)
router.get('/api/reset-password/:token', passwordResetController.checkResetToken)
router.post('/api/reset-password/:token', authLimiter, passwordResetController.resetPassword)

// blocking and chat reports (POST /api/report is already used for post reports)
router.post('/api/block/:userId', jwtMiddleware, blockController.blockUser)
router.delete('/api/block/:userId', jwtMiddleware, blockController.unblockUser)
router.get('/api/block', jwtMiddleware, blockController.listBlocked)
router.post('/api/chat-report', jwtMiddleware, blockController.reportUser)

// 10. public profiles and connections
router.get('/api/users/:id/profile', jwtMiddleware, publicProfileController.getPublicProfile)
router.get('/api/users/:id/connections', jwtMiddleware, publicProfileController.getConnections)
router.get('/api/users/:id/posts', jwtMiddleware, publicProfileController.getPublicPosts)
router.get('/api/connections/requests', jwtMiddleware, publicProfileController.getConnectionRequests)
router.post('/api/connections/:id', jwtMiddleware, publicProfileController.sendConnectionRequest)
router.put('/api/connections/:id/accept', jwtMiddleware, publicProfileController.acceptConnection)
router.put('/api/connections/:id/decline', jwtMiddleware, publicProfileController.declineConnection)
router.delete('/api/connections/:id', jwtMiddleware, publicProfileController.deleteConnection)

// 1. authentication
router.post('/api/register',authLimiter,userController.userRegister)
router.post('/api/login',authLimiter,userController.userLogin)
router.post('/api/google-login',authLimiter,userController.googleLogin)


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
router.put('/api/updatepost/:id',jwtMiddleware,postUploadMiddleware(3),postController.editPost)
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
router.put('/api/group-chat/:chatId/members/remove',jwtMiddleware,chatController.removeGroupMember)
router.put('/api/group-chat/:chatId/leave',jwtMiddleware,chatController.leaveGroup)
router.put('/api/chat/:chatId/pin',jwtMiddleware,chatController.setChatPinned)
router.delete('/api/chat/:chatId',jwtMiddleware,chatController.deleteChatForUser)
router.put('/api/chat/:chatId/read',jwtMiddleware,chatController.markChatRead)
router.put('/api/chat/:chatId/clear',jwtMiddleware,chatController.clearChatForUser)


// 5.message
router.post('/api/message', jwtMiddleware, messageAttachmentMiddleware.single('attachment'), messageController.sendMessage)
router.get('/api/message/:chatId', jwtMiddleware, messageController.fetchMessages)
router.put('/api/message/:messageId', jwtMiddleware, messageController.editMessage)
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
    postUploadMiddleware(maxFiles)(req, res, next);
  },
  postController.addPost
);


// daily bug: one puzzle a day in the user's selected language
router.get('/api/daily-bug', jwtMiddleware, dailyBugController.getDailyBug)
router.post('/api/daily-bug/guess', jwtMiddleware, dailyBugController.guessDailyBug)
router.post('/api/daily-bug/reveal', jwtMiddleware, dailyBugController.revealDailyBug)


// 7.user profile update
//fetch user detatils
router.get('/api/userData',jwtMiddleware,userController.user)
router.put('/api/updateData',jwtMiddleware,profilePhotoMiddleware,userController.updateUser)
router.delete("/api/user-deleteUser/:id",jwtMiddleware,userController.deleteOwnUser)


// 8. settings
router.get('/api/me/security', jwtMiddleware, settingsController.getSecurity)
router.put('/api/me/password', jwtMiddleware, settingsController.changePassword)
router.put('/api/me/notifications', jwtMiddleware, settingsController.updateNotifications)
router.delete('/api/me', jwtMiddleware, settingsController.deleteMe)
// signed-in devices
router.get('/api/sessions', jwtMiddleware, settingsController.listSessions)
router.delete('/api/sessions', jwtMiddleware, settingsController.revokeOtherSessions)
router.delete('/api/sessions/:id', jwtMiddleware, settingsController.revokeSession)
router.post('/api/logout', jwtMiddleware, settingsController.logout)


// 9. notifications
router.get('/api/notifications', jwtMiddleware, notificationController.getNotifications)
router.get('/api/notifications/unread-count', jwtMiddleware, notificationController.getUnreadCount)
router.put('/api/notifications/read', jwtMiddleware, notificationController.markAllRead)
router.put('/api/notifications/:id/read', jwtMiddleware, notificationController.markNotificationRead)
router.delete('/api/notifications', jwtMiddleware, notificationController.clearAllNotifications)
router.delete('/api/notifications/:id', jwtMiddleware, notificationController.deleteNotification)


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
