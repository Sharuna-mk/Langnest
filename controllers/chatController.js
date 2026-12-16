const Chat = require('../models/chatModel')
const ChatState = require('../models/chatStateModel')
const User = require('../models/userModel')
const mongoose = require('mongoose')

// individual chat session
exports.accessChat = async(req,res)=>{
    const id = req.payload.id //current user id
    const {senderId} = req.body //userid that we send data

    if (!mongoose.isValidObjectId(senderId) || senderId === String(id)) {
        return res.status(400).json({ message: 'A valid other user is required' })
    }

    try {
        const recipient = await User.findById(senderId).select('_id')
        if (!recipient) return res.status(404).json({ message: 'User not found' })

        let chat = await Chat.findOne({
            isGroupChat: false,
            users: { $all: [id, senderId], $size: 2 }
        })
            .populate('users', 'username profile')
            .populate({
                path: 'latestMessage',
                populate: { path: 'senderId', select: 'username profile' }
            })

        if (!chat) {
            const createdChat = await Chat.create({ chatName: '', isGroupChat: false, users: [id, senderId] })
            chat = await Chat.findById(createdChat._id).populate('users', 'username profile')
        }

        await ChatState.findOneAndUpdate(
            { chatId: chat._id, userId: id },
            { $set: { isHidden: false }, $setOnInsert: { unreadCount: 0, isPinned: false } },
            { upsert: true, setDefaultsOnInsert: true }
        )

        return res.status(200).json(chat)
    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}

//fetch all chats

exports.fetchChat = async (req, res) => {
    const userId = req.payload.id;
    try {
        let results = await Chat.find({ users: { $elemMatch: { $eq: userId } } })
            .populate("users", "-password")
            .populate("groupAdmin", "username profile")
            .populate({
                path: "latestMessage",
                populate: { path: "senderId", select: "username profile" }
            })
            .sort({ updatedAt: -1 });

        const states = await ChatState.find({ userId, chatId: { $in: results.map((chat) => chat._id) } })
        const stateByChatId = new Map(states.map((state) => [String(state.chatId), state]))
        results = results
            .filter((chat) => !stateByChatId.get(String(chat._id))?.isHidden)
            .map((chat) => {
                const state = stateByChatId.get(String(chat._id))
                return {
                    ...chat.toObject(),
                    unreadCount: state?.unreadCount || 0,
                    isPinned: state?.isPinned || false
                }
            })
            .sort((left, right) => Number(right.isPinned) - Number(left.isPinned) || new Date(right.updatedAt) - new Date(left.updatedAt))

        return res.status(200).json(results)
    } catch (error) {
        console.error("Fetch Chat Error:", error);
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

exports.setChatPinned = async (req, res) => {
    const { chatId } = req.params
    const userId = req.payload.id
    const isPinned = req.body?.isPinned

    if (!mongoose.isValidObjectId(chatId) || typeof isPinned !== 'boolean') {
        return res.status(400).json({ message: 'A valid chat and pinned state are required' })
    }

    try {
        const isMember = await Chat.exists({ _id: chatId, users: userId })
        if (!isMember) return res.status(404).json({ message: 'Chat not found' })

        const state = await ChatState.findOneAndUpdate(
            { chatId, userId },
            { $set: { isPinned, isHidden: false } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        )
        return res.status(200).json({ chatId, isPinned: state.isPinned })
    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}

exports.deleteChatForUser = async (req, res) => {
    const { chatId } = req.params
    const userId = req.payload.id
    if (!mongoose.isValidObjectId(chatId)) return res.status(400).json({ message: 'Invalid chat ID' })

    try {
        const isMember = await Chat.exists({ _id: chatId, users: userId })
        if (!isMember) return res.status(404).json({ message: 'Chat not found' })

        await ChatState.findOneAndUpdate(
            { chatId, userId },
            { $set: { isHidden: true, unreadCount: 0 } },
            { upsert: true, setDefaultsOnInsert: true }
        )
        return res.status(200).json({ chatId, deleted: true })
    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}

exports.markChatRead = async (req, res) => {
    const { chatId } = req.params
    const userId = req.payload.id
    if (!mongoose.isValidObjectId(chatId)) return res.status(400).json({ message: 'Invalid chat ID' })

    try {
        const chat = await Chat.findOne({ _id: chatId, users: userId }).select('updatedAt')
        if (!chat) return res.status(404).json({ message: 'Chat not found' })

        await ChatState.findOneAndUpdate(
            { chatId, userId },
            { $set: { unreadCount: 0, lastReadAt: new Date(), isHidden: false } },
            { upsert: true, setDefaultsOnInsert: true }
        )
        return res.status(200).json({ chatId, unreadCount: 0 })
    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}


//create group chat
exports.groupChat = async (req, res) => {
    const chatName = typeof req.body.chatName === 'string' ? req.body.chatName.trim() : ''
    const id = req.payload.id;

    if (!chatName || chatName.length > 80 || !req.body.users) {
        return res.status(400).json({ message: 'A group name (up to 80 characters) and participants are required' })
    }

    let users
    try {
        users = Array.isArray(req.body.users) ? req.body.users : JSON.parse(req.body.users)
    } catch {
        return res.status(400).json({ message: 'Participants must be a list of user IDs' })
    }

    if (!Array.isArray(users)) return res.status(400).json({ message: 'Participants must be a list' })
    const participantIds = [...new Set(users.map(String).filter((userId) => userId !== String(id)))]
    if (participantIds.length < 1 || participantIds.some((userId) => !mongoose.isValidObjectId(userId))) {
        return res.status(400).json({ message: 'Choose at least one valid participant' })
    }

    try {
        const participantCount = await User.countDocuments({ _id: { $in: participantIds } })
        if (participantCount !== participantIds.length) {
            return res.status(400).json({ message: 'One or more participants could not be found' })
        }

        const indiGroupChat = await Chat.create({
            chatName,
            users: [...participantIds, id],
            isGroupChat: true,
            groupAdmin: id
        });

        const fullGroupChat = await Chat.findById(indiGroupChat._id)
            .populate("users", "-password")
            .populate("groupAdmin", "-password");

        return res.status(201).json(fullGroupChat)
    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
};

exports.addGroupMembers = async (req, res) => {
    const { chatId } = req.params
    const requestedIds = Array.isArray(req.body.userIds) ? req.body.userIds.map(String) : []
    if (!mongoose.isValidObjectId(chatId) || requestedIds.length === 0 || requestedIds.some((userId) => !mongoose.isValidObjectId(userId))) {
        return res.status(400).json({ message: 'A valid group and participant list are required' })
    }

    try {
        const group = await Chat.findOne({ _id: chatId, isGroupChat: true })
        if (!group) return res.status(404).json({ message: 'Group not found' })
        if (String(group.groupAdmin) !== String(req.payload.id)) {
            return res.status(403).json({ message: 'Only the group admin can add members' })
        }

        const existingIds = new Set(group.users.map(String))
        const newIds = [...new Set(requestedIds)].filter((userId) => !existingIds.has(userId))
        if (newIds.length === 0) return res.status(400).json({ message: 'These users are already in the group' })

        const userCount = await User.countDocuments({ _id: { $in: newIds } })
        if (userCount !== newIds.length) return res.status(400).json({ message: 'One or more users could not be found' })

        const updatedGroup = await Chat.findByIdAndUpdate(
            chatId,
            { $addToSet: { users: { $each: newIds } } },
            { new: true }
        )
            .populate('users', 'username profile')
            .populate('groupAdmin', 'username profile')

        return res.status(200).json(updatedGroup)
    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}

//rename group
exports.renameGroup = async (req, res) => {
    const { chatId } = req.body
    const chatName = typeof req.body.chatName === 'string' ? req.body.chatName.trim() : ''
    if (!mongoose.isValidObjectId(chatId) || !chatName || chatName.length > 80) {
        return res.status(400).json({ message: 'A valid group and name are required' })
    }

    try {
        const updateName = await Chat.findOneAndUpdate(
            { _id: chatId, isGroupChat: true, groupAdmin: req.payload.id },
            { chatName },
            { new: true }
        )
            .populate('users', 'username profile')
            .populate('groupAdmin', 'username profile')

        if (!updateName) return res.status(404).json({ message: 'Group not found or you are not an admin' })
        return res.status(200).json(updateName)
    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}

    