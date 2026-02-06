const Chat = require('../models/chatModel')
const User = require('../models/userModel')

// individual chat session
exports.accessChat = async(req,res)=>{
    const id = req.payload.id //current user id
    const {senderId} = req.body //userid that we send data

    if(!senderId){
        res.status(400).json("UserId param not send with request");
    }
    else{

        var isChat = await Chat.find({
            isGroupChat :false,
            $and:[
                {users:{$elemMatch : {$eq : id }}},
                {users: {$elemMatch: {$eq: senderId}}}
            ]
        }).populate('users',"-password").populate("latestMessage")

        isChat = await User.populate(isChat,{
            path:'latestMessage.senderId',
            select:'username email profile'
        })

        if(isChat.length >0){
            res.send(isChat[0])
        }else{

            var chatData = {
                chatName: "",
                isGroupChat: false,
                users :[id,senderId]
            }
            try {
                const createdChat = await Chat.create(chatData);
                const fullChat = await Chat.findOne({_id: createdChat._id}).populate("users","-password")
                res.status(200).send(fullChat)
            } catch (error) {
                res.status(500).json("ERROR",error)
            }
        }

    }
}

//fetch all chats

exports.fetchChat = async (req, res) => {
    const userId = req.payload.id;
    try {
        let results = await Chat.find({ users: { $elemMatch: { $eq: userId } } })
            .populate("users", "-password")
            .populate("groupAdmin", "-password")
            .populate({
                path: "latestMessage",
                populate: { path: "senderId", select: "username email profile" }
            })
            .sort({ updatedAt: -1 });

        res.status(200).json(results);
    } catch (error) {
        console.error("Fetch Chat Error:", error);
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};


//create group chat
exports.groupChat = async (req, res) => {
    const { chatName  } = req.body;
    const id = req.payload.id;

    if (!chatName || !req.body.users) {
        return res.status(400).json("Chat name and users are required");
    }
   
    var users = JSON.parse(req.body.users)

    if (!Array.isArray(users) || users.length < 2) {
        return res
            .status(400)
            .send("More than 2 users are required to create a group chat");
    }

    // add logged-in user as admin
    users.push(id);

    try {
        const indiGroupChat = await Chat.create({
            chatName,
            users,
            isGroupChat: true,
            groupAdmin: id
        });

        const fullGroupChat = await Chat.findById(indiGroupChat._id)
            .populate("users", "-password")
            .populate("groupAdmin", "-password");

        res.status(200).json(fullGroupChat);
    } catch (error) {
        res.status(500).json(error);
    }
};

//rename group
exports.renameGroup =async(req,res) =>{
    const {chatId,chatName} = req.body    
    try {
            const updateName = await Chat.findByIdAndUpdate(
            chatId,{chatName:chatName},{new:true})
            .populate("users","-password").
            populate("groupAdmin","-password")
            if(!updateName){
                res.status(400).json("ERROR",error)
            }
            else{
        res.status(200).json(updateName)
            }
        
    } catch (error) {
         res.status(500).json("ERROR",error)
    }
}

    