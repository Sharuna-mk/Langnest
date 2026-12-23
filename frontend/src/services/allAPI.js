import { baseURL } from "./baseUrl"
import commonAPI from "./commonAPI"

// 1. authentication
//register
export const registerUser = async(reqBody)=>{

    return await commonAPI('POST',`${baseURL}/api/register`,reqBody,{})
}

//login
export const loginUser = async(reqBody) =>{
    return await commonAPI('POST',`${baseURL}/api/login`,reqBody,{})
}
//login-google
export const googleUser = async(reqBody) =>{
    return await commonAPI('POST',`${baseURL}/api/google-login`,reqBody,{})
}

// 2. language selection

export const addLanguage = async(reqBody,reqHeader) =>{
    return await commonAPI('PUT',`${baseURL}/api/user/language`,reqBody,reqHeader)
}
 // POST
// 1. Add POST
export const addPost = async(reqBody,reqHeader) =>{
    return await commonAPI('POST',`${baseURL}/api/addpost`,reqBody,reqHeader)
}

//2. Get POST - Feed
export const getFeedAPI = async(searchKey,reqHeader) =>{
    const url = searchKey
    return await commonAPI('GET',`${url ? `${baseURL}/api/feed?search=${searchKey}` : `${baseURL}/api/feed`}`,{},reqHeader)
}
// 3.Report

export const reportPostAPI = async(reqBody,reqHeader)=>{
     return await commonAPI('POST',`${baseURL}/api/report`,reqBody,reqHeader)
}

// 4.like
export const likePostAPI = async(reqBody,reqHeader)=>{
     return await commonAPI('PUT',`${baseURL}/api/like`,reqBody,reqHeader)
}
// 4.1 unlike
export const unLikePostAPI = async(reqBody,reqHeader)=>{
     return await commonAPI('PUT',`${baseURL}/api/like`,reqBody,reqHeader)
}

export const getPostCommentsAPI = async(postId,reqHeader)=>{
    return await commonAPI('GET',`${baseURL}/api/posts/${postId}/comments`,{},reqHeader)
}

export const addPostCommentAPI = async(postId,reqBody,reqHeader)=>{
    return await commonAPI('POST',`${baseURL}/api/posts/${postId}/comments`,reqBody,reqHeader)
}

//4. get post -user
export const userFeed = async(reqHeader)=>{
      return await commonAPI('GET',`${baseURL}/api/posts`,{},reqHeader)
}
//view post
export const viewPostAPI = async(id, reqHeader = {})=>{
      return await commonAPI('GET',`${baseURL}/api/posts/${id}`,{},reqHeader)
}
//edit post
export const EditPostAPI = async(id,reqBody,reqHeader) =>{
    return await commonAPI('PUT',`${baseURL}/api/updatepost/${id}`,reqBody,reqHeader)
}
//delete post
export const deletePostAPI = async(id,reqHeader) =>{
    return await commonAPI('DELETE',`${baseURL}/api/deletepost/${id}`,{},reqHeader)
}

//3 chat 
// 3. Chat APIs

// Search users
export const searchUserAPI = async (searchKey, reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/user-search?search=${searchKey}`, {}, reqHeader);
};

// People for the feed search box: all languages, the searcher's language first
export const searchPeopleAPI = async (q, sameLanguage, reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/people-search?q=${encodeURIComponent(q)}&sameLanguage=${sameLanguage ? 'true' : 'false'}`, {}, reqHeader);
};

// Access (start) 1-1 chat
export const accessChatAPI = async (reqBody, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/access-chat`, reqBody, reqHeader);
};

// Fetch all chats of logged-in user
export const fetchChatsAPI = async (reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/get-chat`, {}, reqHeader);
};

// Create group chat
export const createGroupChatAPI = async (reqBody, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/group-chat`, reqBody, reqHeader);
};

export const addGroupMembersAPI = async (chatId, reqBody, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/group-chat/${chatId}/members`, reqBody, reqHeader);
};

export const setChatPinnedAPI = async (chatId, isPinned, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/chat/${chatId}/pin`, { isPinned }, reqHeader);
};

export const deleteChatForUserAPI = async (chatId, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/chat/${chatId}`, {}, reqHeader);
};

export const markChatReadAPI = async (chatId, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/chat/${chatId}/read`, {}, reqHeader);
};

export const deleteMessageAPI = async (messageId, scope, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/message/${messageId}`, { scope }, reqHeader);
};

export const setMessageReactionAPI = async (messageId, emoji, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/message/${messageId}/reaction`, { emoji }, reqHeader);
};

export const setMessagePinnedAPI = async (messageId, isPinned, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/message/${messageId}/pin`, { isPinned }, reqHeader);
};

// Clear a chat's history for me only
export const clearChatAPI = async (chatId, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/chat/${chatId}/clear`, {}, reqHeader);
};

// Edit my own text message
export const editMessageAPI = async (messageId, content, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/message/${messageId}`, { content }, reqHeader);
};

// Blocking
export const blockUserAPI = async (userId, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/block/${userId}`, {}, reqHeader);
};

export const unblockUserAPI = async (userId, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/block/${userId}`, {}, reqHeader);
};

export const getBlockedUsersAPI = async (reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/block`, {}, reqHeader);
};

// Report a person or one of their messages in a chat
export const reportChatUserAPI = async (reqBody, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/chat-report`, reqBody, reqHeader);
};

// Group admin removes a member
export const removeGroupMemberAPI = async (chatId, userId, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/group-chat/${chatId}/members/remove`, { userId }, reqHeader);
};

// Leave a group
export const leaveGroupAPI = async (chatId, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/group-chat/${chatId}/leave`, {}, reqHeader);
};

// Rename group chat
export const renameGroupChatAPI = async (reqBody, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/rename-groupchat`, reqBody, reqHeader);
};

// Messages

// Fetch messages of a chat
export const fetchMessagesAPI = async (chatId, reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/message/${chatId}`, {}, reqHeader);
};

// Send a message in a chat
export const sendMessageAPI = async (reqBody, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/message`, reqBody, reqHeader);
};


//4 user
export const userAPI = async(reqHeader)=>{
      return await commonAPI('GET',`${baseURL}/api/userData`,{},reqHeader)
}
export const userUpdateAPI = async(reqBody,reqHeader)=>{
     return await commonAPI('PUT',`${baseURL}/api/updateData`,reqBody,reqHeader)
}


// 5 Payment
export const createCheckoutSessionAPI = async (reqHeader) => {
    return await commonAPI('POST',`${baseURL}/api/payment/create-session`,{},reqHeader);};

export const UpdatePremiumAPI = async (reqBody,reqHeader) => {
    return await commonAPI('POST',`${baseURL}/api/payment/update-premium`,reqBody,reqHeader);};

// Admin

export const allUserAPI = async(reqHeader)=>{
     return await commonAPI('GET',`${baseURL}/api/allUser`,{},reqHeader)
}
export const allReportsAPI = async(reqHeader)=>{
     return await commonAPI('GET',`${baseURL}/api/allReports`,{},reqHeader)
}
//ignore Report
export const ignoreReportsAPI = async(reqBody,reqHeader)=>{
     return await commonAPI('PUT',`${baseURL}/api/ignoreReport`,reqBody,reqHeader)
}
//delete Report
export const deleteReportsAPI = async(postId,reqHeader)=>{
     return await commonAPI('DELETE',`${baseURL}/api/deleteReport/${postId}`,{},reqHeader)
}

//userList-search
export const adminSearchUserAPI = async (searchKey, reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/userList?search=${searchKey}`, {}, reqHeader);
};
// userList -deleteUser
export const adminDeleteUserAPI = async (id, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/admin-deleteUser/${id}`, {}, reqHeader);
};

export const adminAPI = async ( reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/getAdmin`, {}, reqHeader);
};

export const updateadminAPI = async ( reqBody,reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/updateAdmin`, reqBody, reqHeader);
};


//chart
export const chartPieAPI = async ( reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/chart-language`, {}, reqHeader);
};
export const chartLineAPI = async ( reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/chart-premium`, {}, reqHeader);
};

// 6. Notifications

// Get all notifications
export const getNotificationsAPI = async (reqHeader, { cursor, limit } = {}) => {
    const params = new URLSearchParams();
    if (cursor) params.set('cursor', cursor);
    if (limit) params.set('limit', String(limit));
    const query = params.toString();
    return await commonAPI(
        'GET',
        `${baseURL}/api/notifications${query ? `?${query}` : ''}`,
        {},
        reqHeader
    );
};

// Mark all notifications as read
export const markNotificationsReadAPI = async (reqHeader) => {
    return await commonAPI(
        'PUT',
        `${baseURL}/api/notifications/read`,
        {},
        reqHeader
    );
};

// 7. Daily bug
// Today's puzzle for the user's selected language, their progress and streak
export const getDailyBugAPI = async (reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/daily-bug`, {}, reqHeader)
}
// reqBody: { line, puzzleId }
export const guessDailyBugAPI = async (reqBody, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/daily-bug/guess`, reqBody, reqHeader)
}
// reqBody: { puzzleId }
export const revealDailyBugAPI = async (reqBody, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/daily-bug/reveal`, reqBody, reqHeader)
}

// 8. Settings
// { hasPassword }: false for Google accounts that never set one
export const getSecurityAPI = async (reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/me/security`, {}, reqHeader)
}
// reqBody: { currentPassword?, newPassword }
export const changePasswordAPI = async (reqBody, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/me/password`, reqBody, reqHeader)
}
// reqBody: any of { notifyComments, notifyReplies, notifyLikes } as booleans
export const updateNotificationPrefsAPI = async (reqBody, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/me/notifications`, reqBody, reqHeader)
}
// reqBody: { confirm: 'delete', password? }
export const deleteAccountAPI = async (reqBody, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/me`, reqBody, reqHeader)
}
// Signed-in devices
export const getSessionsAPI = async (reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/sessions`, {}, reqHeader)
}
export const endSessionAPI = async (sessionId, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/sessions/${sessionId}`, {}, reqHeader)
}
export const endOtherSessionsAPI = async (reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/sessions`, {}, reqHeader)
}
export const logoutAPI = async (reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/logout`, {}, reqHeader)
}

// 9. Public profiles and connections
export const getPublicProfileAPI = async (id, reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/users/${id}/profile`, {}, reqHeader)
}

export const getPublicPostsAPI = async (id, cursor, limit, reqHeader) => {
    const params = new URLSearchParams()
    if (cursor) params.set('cursor', cursor)
    params.set('limit', String(limit || 12))
    return await commonAPI('GET', `${baseURL}/api/users/${id}/posts?${params}`, {}, reqHeader)
}

export const sendConnectionAPI = async (id, reqHeader) => {
    return await commonAPI('POST', `${baseURL}/api/connections/${id}`, {}, reqHeader)
}

export const acceptConnectionAPI = async (id, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/connections/${id}/accept`, {}, reqHeader)
}

export const declineConnectionAPI = async (id, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/connections/${id}/decline`, {}, reqHeader)
}

export const deleteConnectionAPI = async (id, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/connections/${id}`, {}, reqHeader)
}

// 10. Notification feed actions and connection requests
export const markNotificationReadAPI = async (id, reqHeader) => {
    return await commonAPI('PUT', `${baseURL}/api/notifications/${encodeURIComponent(id)}/read`, {}, reqHeader)
}
export const deleteNotificationAPI = async (id, reqHeader) => {
    return await commonAPI('DELETE', `${baseURL}/api/notifications/${encodeURIComponent(id)}`, {}, reqHeader)
}
export const getConnectionRequestsAPI = async (reqHeader) => {
    return await commonAPI('GET', `${baseURL}/api/connections/requests`, {}, reqHeader)
}

// People connected to a user, with optional username search (page is 1-based)
export const getConnectionsListAPI = async (id, q, page, reqHeader) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    params.set('page', String(page || 1))
    return await commonAPI('GET', `${baseURL}/api/users/${id}/connections?${params}`, {}, reqHeader)
}

// Forgot password (signed out)
export const forgotPasswordAPI = async (reqBody) => {
    return await commonAPI('POST', `${baseURL}/api/forgot-password`, reqBody, {})
}

export const checkResetTokenAPI = async (token) => {
    return await commonAPI('GET', `${baseURL}/api/reset-password/${encodeURIComponent(token)}`, {}, {})
}

export const resetPasswordAPI = async (token, reqBody) => {
    return await commonAPI('POST', `${baseURL}/api/reset-password/${encodeURIComponent(token)}`, reqBody, {})
}
