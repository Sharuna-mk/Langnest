const Message = require('../models/messageModel')
const User = require('../models/userModel')
const Chat = require('../models/chatModel')

// //get all user except the logged in user
// exports.getUserForSidebar = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const chats = await Message.aggregate([
//       {
//         $match: {
//           $or: [
//             { senderId: userId },
//             { receiverId: userId }
//           ]
//         }
//       },
//       {
//         $project: {
//           otherUser: {
//             $cond: [
//               { $eq: ["$senderId", userId] },
//               "$receiverId",
//               "$senderId"
//             ]
//           },
//           createdAt: 1
//         }
//       },
//       {
//         $group: {
//           _id: "$otherUser",
//           lastMessageAt: { $max: "$createdAt" }
//         }
//       },
//       {
//         $sort: { lastMessageAt: -1 }
//       }
//     ]);

//     const userIds = chats.map(chat => chat._id);

//     
//     const users = await User.find({ _id: { $in: userIds } })
//       .select("-password");

//    
//     const unseenCounts = await Message.aggregate([
//       {
//         $match: {
//           receiverId: userId,
//           seen: false
//         }
//       },
//       {
//         $group: {
//           _id: "$senderId",
//           count: { $sum: 1 }
//         }
//       }
//     ]);

//     // Convert unseen counts to object
//     const unseenmsg = {};
//     unseenCounts.forEach(item => {
//       unseenmsg[item._id] = item.count;
//     });

//     res.status(200).json({
//       success: true,
//       users,
//       unseenmsg
//     });

//   } catch (error) {
//     console.error("Sidebar error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Failed to fetch sidebar users"
//     });
//   }
// };

//send Messages

exports.sendMessage = async (req, res) => {
  const { content, chatId } = req.body;
  const senderId = req.payload.id;

  try {
    if (!content || !chatId) {
      return res.status(400).json("message content required!");
    }

    let message = await Message.create({
      senderId,
      chat: chatId,
      content
    });

    // populate sender + chat
    message = await message.populate("senderId", "username profile");
    message = await message.populate("chat");

    // populate chat.users
    message = await User.populate(message, {
      path: "chat.users",
      select: "username email profile"
    });

    await Chat.findByIdAndUpdate(
      chatId,
      { latestMessage: message },
      { new: true }
    );
    

    res.status(200).json(message);

  } catch (error) {
    res.status(500).json(error);
  }
};


exports.fetchMessages = async (req, res) => {
  
  try {
    const { chatId } = req.params

    const messages = await Message.find({ chat: chatId })
      .populate('senderId', 'username profile')
      .sort({ createdAt: 1 })

    res.status(200).json(messages)
  } catch (error) {
    res.status(500).json(error)
  }

}