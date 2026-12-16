const User = require('../models/userModel');
const Notification = require('../models/notificationModel');
const mongoose = require('mongoose');

// POST /api/follow/:userId
const followUser = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (currentUserId === targetUserId) {
            return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
        }

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId)
        ]);

        if (!currentUser || !targetUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isAlreadyFollowing = currentUser.following.some(
            (id) => id.toString() === targetUserId
        );

        if (isAlreadyFollowing) {
            currentUser.following = currentUser.following.filter(
                (id) => id.toString() !== targetUserId
            );
            targetUser.followers = targetUser.followers.filter(
                (id) => id.toString() !== currentUserId
            );

            await Promise.all([currentUser.save(), targetUser.save()]);

            return res.status(200).json({
                success: true,
                isFollowing: false,
                followersCount: targetUser.followers.length
            });
        }

        currentUser.following.push(targetUserId);
        targetUser.followers.push(currentUserId);

        await Promise.all([currentUser.save(), targetUser.save()]);

        const notification = await Notification.create({
            recipient: targetUserId,
            sender: currentUserId,
            type: 'follow',
            title: 'New Follower',
            body: `${currentUser.name || currentUser.username} started following you`
        });
        if (global.emitToUser) global.emitToUser(targetUserId, 'newNotification', notification);

        return res.status(200).json({
            success: true,
            isFollowing: true,
            followersCount: targetUser.followers.length
        });
    } catch (error) {
        console.error('followUser error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// DELETE /api/follow/:userId
const unfollowUser = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId)
        ]);

        if (!currentUser || !targetUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        currentUser.following = currentUser.following.filter(
            (id) => id.toString() !== targetUserId
        );
        targetUser.followers = targetUser.followers.filter(
            (id) => id.toString() !== currentUserId
        );

        await Promise.all([currentUser.save(), targetUser.save()]);

        return res.status(200).json({
            success: true,
            isFollowing: false,
            followersCount: targetUser.followers.length
        });
    } catch (error) {
        console.error('unfollowUser error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// POST /api/connection/:userId
const sendConnectionRequest = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (currentUserId === targetUserId) {
            return res.status(400).json({ success: false, message: 'You cannot connect with yourself' });
        }

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId)
        ]);

        if (!currentUser || !targetUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isAlreadyConnected = currentUser.connections.some(
            (id) => id.toString() === targetUserId
        );

        if (isAlreadyConnected) {
            return res.status(400).json({ success: false, message: 'Already connected with this user' });
        }

        const isPending = targetUser.connectionRequests.some(
            (req) => req.from && req.from.toString() === currentUserId && req.status === 'pending'
        );

        if (isPending) {
            return res.status(400).json({ success: false, message: 'Connection request already pending' });
        }

        targetUser.connectionRequests.push({
            from: currentUserId,
            status: 'pending',
            createdAt: new Date()
        });

        await targetUser.save();

        const connReqNotif = await Notification.create({
            recipient: targetUserId,
            sender: currentUserId,
            type: 'connection_request',
            title: 'Connection Request',
            body: `${currentUser.name || currentUser.username} sent you a connection request`
        });
        if (global.emitToUser) global.emitToUser(targetUserId, 'newNotification', connReqNotif);

        return res.status(200).json({ success: true, message: 'Connection request sent' });
    } catch (error) {
        console.error('sendConnectionRequest error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// PUT /api/connection/:userId
const respondToConnectionRequest = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const requesterId = req.params.userId;
        const { action } = req.body;

        if (!['accept', 'reject'].includes(action)) {
            return res.status(400).json({ success: false, message: 'Action must be accept or reject' });
        }

        if (!mongoose.Types.ObjectId.isValid(requesterId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const [currentUser, requester] = await Promise.all([
            User.findById(currentUserId),
            User.findById(requesterId)
        ]);

        if (!currentUser || !requester) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const requestIndex = currentUser.connectionRequests.findIndex(
            (r) => r.from && r.from.toString() === requesterId && r.status === 'pending'
        );

        if (requestIndex === -1) {
            return res.status(404).json({ success: false, message: 'Connection request not found' });
        }

        if (action === 'accept') {
            currentUser.connectionRequests.splice(requestIndex, 1);

            if (!currentUser.connections.some((id) => id.toString() === requesterId)) {
                currentUser.connections.push(requesterId);
            }
            if (!requester.connections.some((id) => id.toString() === currentUserId)) {
                requester.connections.push(currentUserId);
            }

            await Promise.all([currentUser.save(), requester.save()]);

            const connAcceptNotif = await Notification.create({
                recipient: requesterId,
                sender: currentUserId,
                type: 'connection_accept',
                title: 'Connection Accepted',
                body: `${currentUser.name || currentUser.username} accepted your connection request`
            });
            if (global.emitToUser) global.emitToUser(requesterId, 'newNotification', connAcceptNotif);

            return res.status(200).json({ success: true, message: 'Connection request accepted' });
        }

        currentUser.connectionRequests.splice(requestIndex, 1);
        await currentUser.save();

        return res.status(200).json({ success: true, message: 'Connection request rejected' });
    } catch (error) {
        console.error('respondToConnectionRequest error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// DELETE /api/connection/:userId
const removeConnection = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId)
        ]);

        if (!currentUser || !targetUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        currentUser.connections = currentUser.connections.filter(
            (id) => id.toString() !== targetUserId
        );
        targetUser.connections = targetUser.connections.filter(
            (id) => id.toString() !== currentUserId
        );

        await Promise.all([currentUser.save(), targetUser.save()]);

        return res.status(200).json({ success: true });
    } catch (error) {
        console.error('removeConnection error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// POST /api/block/:userId
const blockUser = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (currentUserId === targetUserId) {
            return res.status(400).json({ success: false, message: 'You cannot block yourself' });
        }

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId)
        ]);

        if (!currentUser || !targetUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isAlreadyBlocked = currentUser.blockedUsers.some(
            (id) => id.toString() === targetUserId
        );

        if (isAlreadyBlocked) {
            return res.status(400).json({ success: false, message: 'User is already blocked' });
        }

        currentUser.blockedUsers.push(targetUserId);

        currentUser.following = currentUser.following.filter(
            (id) => id.toString() !== targetUserId
        );
        targetUser.followers = targetUser.followers.filter(
            (id) => id.toString() !== currentUserId
        );

        targetUser.following = targetUser.following.filter(
            (id) => id.toString() !== currentUserId
        );
        currentUser.followers = currentUser.followers.filter(
            (id) => id.toString() !== targetUserId
        );

        currentUser.connections = currentUser.connections.filter(
            (id) => id.toString() !== targetUserId
        );
        targetUser.connections = targetUser.connections.filter(
            (id) => id.toString() !== currentUserId
        );

        currentUser.connectionRequests = currentUser.connectionRequests.filter(
            (r) => r.from && r.from.toString() !== targetUserId
        );
        targetUser.connectionRequests = targetUser.connectionRequests.filter(
            (r) => r.from && r.from.toString() !== currentUserId
        );

        await Promise.all([currentUser.save(), targetUser.save()]);

        return res.status(200).json({ success: true, isBlocked: true });
    } catch (error) {
        console.error('blockUser error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// DELETE /api/block/:userId
const unblockUser = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const currentUser = await User.findById(currentUserId);

        if (!currentUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        currentUser.blockedUsers = currentUser.blockedUsers.filter(
            (id) => id.toString() !== targetUserId
        );

        await currentUser.save();

        return res.status(200).json({ success: true, isBlocked: false });
    } catch (error) {
        console.error('unblockUser error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// POST /api/restrict/:userId
const restrictUser = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (currentUserId === targetUserId) {
            return res.status(400).json({ success: false, message: 'You cannot restrict yourself' });
        }

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const currentUser = await User.findById(currentUserId);

        if (!currentUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isAlreadyRestricted = currentUser.restrictedUsers.some(
            (id) => id.toString() === targetUserId
        );

        if (isAlreadyRestricted) {
            currentUser.restrictedUsers = currentUser.restrictedUsers.filter(
                (id) => id.toString() !== targetUserId
            );
            await currentUser.save();
            return res.status(200).json({ success: true, isRestricted: false });
        }

        currentUser.restrictedUsers.push(targetUserId);
        await currentUser.save();

        return res.status(200).json({ success: true, isRestricted: true });
    } catch (error) {
        console.error('restrictUser error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/followers/:userId
const getFollowers = async (req, res) => {
    try {
        const targetUserId = req.params.userId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const user = await User.findById(targetUserId)
            .populate({
                path: 'followers',
                select: 'name username avatar bio onlineStatus',
                options: { skip, limit }
            });

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const totalCount = user.followers.length;

        const fullUser = await User.findById(targetUserId).select('followers');
        const allFollowerIds = fullUser.followers;

        const paginatedUser = await User.findById(targetUserId).populate({
            path: 'followers',
            select: 'name username avatar bio onlineStatus',
            options: { skip, limit }
        });

        const followers = paginatedUser.followers;

        return res.status(200).json({
            success: true,
            followers,
            totalCount: allFollowerIds.length,
            page,
            hasMore: skip + followers.length < allFollowerIds.length
        });
    } catch (error) {
        console.error('getFollowers error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/following/:userId
const getFollowing = async (req, res) => {
    try {
        const targetUserId = req.params.userId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const fullUser = await User.findById(targetUserId).select('following');

        if (!fullUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const totalCount = fullUser.following.length;

        const paginatedUser = await User.findById(targetUserId).populate({
            path: 'following',
            select: 'name username avatar bio onlineStatus',
            options: { skip, limit }
        });

        const following = paginatedUser.following;

        return res.status(200).json({
            success: true,
            following,
            totalCount,
            page,
            hasMore: skip + following.length < totalCount
        });
    } catch (error) {
        console.error('getFollowing error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/connections/:userId
const getConnections = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const targetUserId = req.params.userId;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const user = await User.findById(targetUserId)
            .populate('connections', 'name username avatar bio onlineStatus');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const result = {
            success: true,
            connections: user.connections
        };

        if (currentUserId === targetUserId) {
            const userWithRequests = await User.findById(targetUserId)
                .populate('connectionRequests.from', 'name username avatar bio onlineStatus');
            result.pendingRequests = userWithRequests.connectionRequests.filter(
                (r) => r.status === 'pending'
            );
        }

        return res.status(200).json(result);
    } catch (error) {
        console.error('getConnections error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/connection-requests
const getConnectionRequests = async (req, res) => {
    try {
        const currentUserId = req.payload.id;

        const user = await User.findById(currentUserId)
            .populate('connectionRequests.from', 'name username avatar bio onlineStatus');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const pendingRequests = user.connectionRequests.filter(
            (r) => r.status === 'pending'
        );

        return res.status(200).json({
            success: true,
            requests: pendingRequests,
            totalCount: pendingRequests.length
        });
    } catch (error) {
        console.error('getConnectionRequests error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/search-users?q=&skills=&company=&page=&limit=
const searchUsers = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const { q, skills, company, page: pageQuery, limit: limitQuery } = req.query;
        const page = parseInt(pageQuery) || 1;
        const limit = parseInt(limitQuery) || 20;
        const skip = (page - 1) * limit;

        const currentUser = await User.findById(currentUserId).select('blockedUsers following connections');
        if (!currentUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const blockedByMe = currentUser.blockedUsers.map((id) => id.toString());

        const blockedMeUsers = await User.find({
            blockedUsers: mongoose.Types.ObjectId(currentUserId)
        }).select('_id');
        const blockedMe = blockedMeUsers.map((u) => u._id.toString());

        const excludedIds = [...new Set([...blockedByMe, ...blockedMe, currentUserId])];

        const query = {
            _id: { $nin: excludedIds }
        };

        if (q) {
            query.$or = [
                { name: { $regex: q, $options: 'i' } },
                { username: { $regex: q, $options: 'i' } },
                { email: { $regex: q, $options: 'i' } }
            ];
        }

        if (skills) {
            const skillsArray = skills.split(',').map((s) => s.trim()).filter(Boolean);
            if (skillsArray.length > 0) {
                query.skills = { $in: skillsArray.map((s) => new RegExp(s, 'i')) };
            }
        }

        if (company) {
            query.company = { $regex: company, $options: 'i' };
        }

        const [users, totalCount] = await Promise.all([
            User.find(query)
                .select('name username avatar bio onlineStatus skills company jobTitle')
                .skip(skip)
                .limit(limit),
            User.countDocuments(query)
        ]);

        const myFollowing = currentUser.following.map((id) => id.toString());
        const myConnections = currentUser.connections.map((id) => id.toString());

        const usersWithRelationship = users.map((user) => {
            const userId = user._id.toString();
            return {
                ...user.toObject(),
                isFollowing: myFollowing.includes(userId),
                isConnected: myConnections.includes(userId),
                isBlocked: blockedByMe.includes(userId)
            };
        });

        return res.status(200).json({
            success: true,
            users: usersWithRelationship,
            totalCount,
            page,
            hasMore: skip + users.length < totalCount
        });
    } catch (error) {
        console.error('searchUsers error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/suggested-users
const getSuggestedUsers = async (req, res) => {
    try {
        const currentUserId = req.payload.id;

        const currentUser = await User.findById(currentUserId).select('following blockedUsers');
        if (!currentUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const myFollowingIds = currentUser.following.map((id) => id.toString());
        const blockedIds = currentUser.blockedUsers.map((id) => id.toString());

        const excludedIds = [...new Set([...myFollowingIds, ...blockedIds, currentUserId])];

        if (myFollowingIds.length === 0) {
            const suggested = await User.find({
                _id: { $nin: excludedIds }
            })
                .select('name username avatar bio onlineStatus')
                .limit(10);

            return res.status(200).json({ success: true, users: suggested });
        }

        const followingUsers = await User.find({
            _id: { $in: myFollowingIds }
        }).select('following');

        const mutualCandidates = [];
        for (const fu of followingUsers) {
            for (const followedId of fu.following) {
                const id = followedId.toString();
                if (!excludedIds.includes(id)) {
                    mutualCandidates.push(id);
                }
            }
        }

        const frequency = {};
        for (const id of mutualCandidates) {
            frequency[id] = (frequency[id] || 0) + 1;
        }

        const sortedCandidateIds = Object.keys(frequency)
            .sort((a, b) => frequency[b] - frequency[a])
            .slice(0, 10);

        let suggestedUsers = [];
        if (sortedCandidateIds.length > 0) {
            suggestedUsers = await User.find({
                _id: { $in: sortedCandidateIds }
            }).select('name username avatar bio onlineStatus');
        }

        if (suggestedUsers.length < 10) {
            const remaining = 10 - suggestedUsers.length;
            const fallback = await User.find({
                _id: { $nin: [...excludedIds, ...sortedCandidateIds] }
            })
                .select('name username avatar bio onlineStatus')
                .limit(remaining);
            suggestedUsers = [...suggestedUsers, ...fallback];
        }

        return res.status(200).json({ success: true, users: suggestedUsers });
    } catch (error) {
        console.error('getSuggestedUsers error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/profile/:username
const getUserProfile = async (req, res) => {
    try {
        const currentUserId = req.payload.id;
        const { username } = req.params;

        const profileUser = await User.findOne({ username })
            .select(
                '-password -blockedUsers -restrictedUsers -resetPasswordToken -resetPasswordExpiry -pushTokens -pinnedChats -archivedChats -starredMessages'
            )
            .populate('connections', 'name username avatar');

        if (!profileUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const currentUser = await User.findById(currentUserId).select(
            'following connections blockedUsers'
        );

        const profileUserId = profileUser._id.toString();
        const isFollowing = currentUser.following.some(
            (id) => id.toString() === profileUserId
        );
        const isConnected = currentUser.connections.some(
            (id) => id.toString() === profileUserId
        );
        const isBlocked = currentUser.blockedUsers.some(
            (id) => id.toString() === profileUserId
        );

        const profileFollowerIds = profileUser.followers.map((id) => id.toString());
        const myFollowingIds = currentUser.following.map((id) => id.toString());
        const mutualFollowersCount = profileFollowerIds.filter((id) =>
            myFollowingIds.includes(id)
        ).length;

        const pendingRequest = profileUser.connectionRequests
            ? profileUser.connectionRequests.some(
                  (r) => r.from && r.from.toString() === currentUserId && r.status === 'pending'
              )
            : false;

        const profileObj = profileUser.toObject();
        delete profileObj.connectionRequests;

        return res.status(200).json({
            success: true,
            user: {
                ...profileObj,
                followersCount: profileUser.followers.length,
                followingCount: profileUser.following.length,
                connectionsCount: profileUser.connections.length,
                isFollowing,
                isConnected,
                isBlocked,
                mutualFollowersCount,
                hasPendingRequest: pendingRequest
            }
        });
    } catch (error) {
        console.error('getUserProfile error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = {
    followUser,
    unfollowUser,
    sendConnectionRequest,
    respondToConnectionRequest,
    removeConnection,
    blockUser,
    unblockUser,
    restrictUser,
    getFollowers,
    getFollowing,
    getConnections,
    getConnectionRequests,
    searchUsers,
    getSuggestedUsers,
    getUserProfile
};
