import React, { useContext, useEffect, useState } from 'react';
import { FaUsers } from 'react-icons/fa';
import { toast } from 'sonner';
import { FiBookmark, FiMoreVertical, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import { shareContext } from '../../../context/SearchContextShare';
import {
  accessChatAPI,
  searchUserAPI,
  fetchChatsAPI,
  createGroupChatAPI,
  deleteChatForUserAPI,
  markChatReadAPI,
  setChatPinnedAPI
} from '../../../services/allAPI';
import userImg from '../../../assets/user.webp';
import { useSocket } from '../../../context/socketHooks';

function Leftside({ selectedChat, setSelectedChat, onlineUsers = {} }) {
  const { searchKey, setSearchKey, userChat, setUserChat } = useContext(shareContext);
  const [searchResult, setSearchResult] = useState([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [userDetails, setUserDetails] = useState(null);
  const [groupMode, setGroupMode] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedGroupUsers, setSelectedGroupUsers] = useState([]);
  const [groupError, setGroupError] = useState('');
  const [chatMenuId, setChatMenuId] = useState(null);
  const [typingByChat, setTypingByChat] = useState({});
  const [chatActionError, setChatActionError] = useState('');

  const socket = useSocket();

  // Close the conversation menu when the reader clicks elsewhere or presses Escape
  useEffect(() => {
    if (!chatMenuId) return undefined;
    const closeOutside = (event) => {
      if (!event.target.closest?.('[data-chat-menu]')) setChatMenuId(null);
    };
    const closeOnEscape = (event) => { if (event.key === 'Escape') setChatMenuId(null); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [chatMenuId]);

  useEffect(() => {
    const userToken = sessionStorage.getItem("token");
    const userDetails = sessionStorage.getItem("userDetails");

    if (userToken && userDetails) {
      setToken(userToken);
      setUserDetails(JSON.parse(userDetails));
    }
  }, []);

  useEffect(() => {
    const fetchChats = async () => {
      if (!token) return;

      try {
        setLoading(true);
        const reqheaders = { authorization: `Bearer ${token}` };
        const response = await fetchChatsAPI(reqheaders);
        setUserChat(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        console.log(err);
      } finally {
        setLoading(false);
      }
    };

    fetchChats();
  }, [token, setUserChat]);

  useEffect(() => {
    if (!token || !selectedChat?._id) return;
    let isCurrent = true;
    markChatReadAPI(selectedChat._id, { Authorization: `Bearer ${token}` })
      .then((response) => {
        if (response?.response || !isCurrent) return;
        setUserChat((chats) => chats.map((chat) => (
          chat._id === selectedChat._id ? { ...chat, unreadCount: 0 } : chat
        )));
      })
      .catch((error) => console.error('Unable to mark conversation read', error));
    return () => { isCurrent = false; };
  }, [selectedChat?._id, token, setUserChat]);

  useEffect(() => {
    const searchUserList = async () => {
      if (!searchKey || !token) {
        setSearchResult([]);
        return;
      }

      try {
        const reqheaders = { authorization: `Bearer ${token}` };
        const response = await searchUserAPI(searchKey, reqheaders);
        setSearchResult(response.data);
      } catch (error) {
        console.error('Unable to search users', error);
      }
    };

    searchUserList();
  }, [searchKey, token]);

  const handleAccessChat = async (userId) => {
    try {
      setLoading(true);
      const reqheaders = { authorization: `Bearer ${token}` };
      const response = await accessChatAPI({ senderId: userId }, reqheaders);
      if (response?.response) {
        toast.error(response.response.data?.message || 'Could not open this chat');
        return;
      }

      const chat = response.data;

      setUserChat(prev =>
        prev.find(c => c._id === chat._id) ? prev : [chat, ...prev]
      );

      setSelectedChat(chat);
      setSearchKey("");
      setSearchResult([]);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const toggleGroupUser = (user) => {
    setSelectedGroupUsers((selected) => (
      selected.some((item) => item._id === user._id)
        ? selected.filter((item) => item._id !== user._id)
        : [...selected, user]
    ));
  };

  const handleCreateGroup = async (event) => {
    event.preventDefault();
    if (!groupName.trim() || selectedGroupUsers.length === 0) return;

    setLoading(true);
    setGroupError('');
    try {
      const response = await createGroupChatAPI(
        { chatName: groupName.trim(), users: JSON.stringify(selectedGroupUsers.map((user) => user._id)) },
        { authorization: `Bearer ${token}` }
      );
      const chat = response.data;
      setUserChat((chats) => [chat, ...chats.filter((item) => item._id !== chat._id)]);
      setSelectedChat(chat);
      setGroupMode(false);
      setGroupName('');
      setSelectedGroupUsers([]);
      setSearchKey('');
      setSearchResult([]);
    } catch (error) {
      setGroupError(error.response?.data?.message || 'Could not create the group. Try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!socket) return;

    const handleMessageReceived = (newMessage) => {
      const chatId = newMessage.chat?._id || newMessage.chat;
      setUserChat(prev => {
        const exists = prev.find(c => c._id === chatId);

        if (exists) {
          const isNewMessage = exists.latestMessage?._id !== newMessage._id;
          const isOpen = String(selectedChat?._id) === String(chatId);
          const updated = prev.map(c =>
            c._id === chatId
              ? {
                  ...c,
                  latestMessage: newMessage,
                  updatedAt: newMessage.createdAt,
                  unreadCount: isOpen ? 0 : (c.unreadCount || 0) + (isNewMessage ? 1 : 0)
                }
              : c
          );

          return [
            updated.find(c => c._id === chatId),
            ...updated.filter(c => c._id !== chatId)
          ];
        }

        return newMessage.chat?._id ? [newMessage.chat, ...prev] : prev;
      });
      setTypingByChat((typing) => ({ ...typing, [chatId]: null }));
    };
    const handleTyping = ({ chatId, userId }) => {
      const user = userChat.find((chat) => chat._id === chatId)?.users?.find((member) => String(member._id) === String(userId));
      setTypingByChat((typing) => ({ ...typing, [chatId]: user?.username ? `${user.username} is typing…` : 'Typing…' }));
    };
    const handleStopTyping = ({ chatId }) => {
      setTypingByChat((typing) => ({ ...typing, [chatId]: null }));
    };

    socket.on('receive-message', handleMessageReceived);
    socket.on('typing', handleTyping);
    socket.on('stop-typing', handleStopTyping);
    return () => {
      socket.off('receive-message', handleMessageReceived);
      socket.off('typing', handleTyping);
      socket.off('stop-typing', handleStopTyping);
    };
  }, [socket, selectedChat?._id, setUserChat, userChat]);

  const handleToggleChatPin = async (chat) => {
    const isPinned = !chat.isPinned;
    try {
      const response = await setChatPinnedAPI(chat._id, isPinned, { Authorization: `Bearer ${token}` });
      if (response?.response) throw new Error(response.response.data?.message || 'Could not update pin.');
      setUserChat((chats) => chats
        .map((item) => item._id === chat._id ? { ...item, isPinned } : item)
        .sort((left, right) => Number(right.isPinned) - Number(left.isPinned) || new Date(right.updatedAt) - new Date(left.updatedAt)));
      setChatMenuId(null);
      setChatActionError('');
    } catch (error) {
      setChatActionError(error.message || 'Could not update pin.');
    }
  };

  const handleDeleteChat = async (chat) => {
    try {
      const response = await deleteChatForUserAPI(chat._id, { Authorization: `Bearer ${token}` });
      if (response?.response) throw new Error(response.response.data?.message || 'Could not delete conversation.');
      setUserChat((chats) => chats.filter((item) => item._id !== chat._id));
      if (selectedChat?._id === chat._id) setSelectedChat(null);
      setChatMenuId(null);
      setChatActionError('');
    } catch (error) {
      setChatActionError(error.message || 'Could not delete conversation.');
    }
  };

  return (
    <aside className={`flex h-full min-h-0 min-w-0 flex-col border-r border-gray-200 bg-white text-gray-900 dark:border-gray-800 dark:bg-gray-950 dark:text-white ${selectedChat ? 'max-md:hidden' : ''}`}>
      <header className="flex items-center justify-between gap-2 border-b border-gray-200 px-4 py-4 dark:border-gray-800">
        <div className="min-w-0">
          <h1 className="text-lg font-bold">Messages</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Direct and group chats</p>
        </div>
        <button
          type="button"
          onClick={() => { setGroupMode((open) => !open); setGroupError(''); }}
          aria-label={groupMode ? 'Close group creator' : 'Create group'}
          title={groupMode ? 'Close group creator' : 'Create group'}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#66c2dd]/15 px-2.5 text-sm font-semibold text-[#167b95] transition hover:bg-[#66c2dd]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd] dark:text-[#8cdef2]"
        >
          {groupMode ? <FiX aria-hidden="true" /> : <FiPlus aria-hidden="true" />}
          <span>{groupMode ? 'Close' : 'New group'}</span>
        </button>
      </header>

      <div className="border-b border-gray-200 p-3 dark:border-gray-800">
        <input
          type="search"
          aria-label={groupMode ? 'Search people to add to group' : 'Search people'}
          className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm outline-none transition focus:border-[#66c2dd] focus:ring-2 focus:ring-[#66c2dd]/20 dark:border-gray-700 dark:bg-gray-900"
          placeholder={groupMode ? 'Find people to add...' : 'Search people...'}
          value={searchKey || ''}
          onChange={(event) => setSearchKey(event.target.value)}
        />
      </div>

      {groupMode && (
        <form onSubmit={handleCreateGroup} className="space-y-3 border-b border-gray-200 p-3 dark:border-gray-800">
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
            Group name
            <input
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              maxLength={80}
              placeholder="e.g. React study group"
              className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-normal text-gray-900 outline-none focus:border-[#66c2dd] dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </label>
          {selectedGroupUsers.length > 0 && (
            <div className="scrollbar-hide flex max-h-16 flex-wrap gap-1.5 overflow-y-auto">
              {selectedGroupUsers.map((user) => (
                <button
                  key={user._id}
                  type="button"
                  onClick={() => toggleGroupUser(user)}
                  className="rounded-full bg-[#66c2dd]/15 px-2.5 py-1 text-xs font-medium text-[#167b95] dark:text-[#8cdef2]"
                  aria-label={`Remove ${user.username} from group`}
                >
                  {user.username} ×
                </button>
              ))}
            </div>
          )}
          {groupError && <p role="alert" className="text-xs text-red-500">{groupError}</p>}
          <button
            type="submit"
            disabled={!groupName.trim() || selectedGroupUsers.length === 0 || loading}
            className="w-full rounded-lg bg-[#167b95] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#12677d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Creating group...' : `Create group${selectedGroupUsers.length ? ` · ${selectedGroupUsers.length + 1} members` : ''}`}
          </button>
        </form>
      )}

      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto">
        {chatActionError && <p role="alert" className="mx-3 mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/40 dark:text-red-300">{chatActionError}</p>}
        {searchKey ? (
          <div className="p-2">
            {searchResult.map((user) => {
              const isSelected = selectedGroupUsers.some((member) => member._id === user._id)
              return (
                <button
                  key={user._id}
                  type="button"
                  onClick={() => groupMode ? toggleGroupUser(user) : handleAccessChat(user._id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${isSelected ? 'bg-[#66c2dd]/15' : 'hover:bg-gray-100 dark:hover:bg-gray-900'}`}
                >
                  <span className="relative shrink-0">
                    <img src={user.profile || userImg} alt="" className="h-10 w-10 rounded-full object-cover" />
                    {onlineUsers[user._id] && <span aria-hidden="true" className="absolute -bottom-px -right-px h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-950" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{user.username}</span>
                    <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{user.bio || (onlineUsers[user._id] ? 'Active now' : 'Start a conversation')}</span>
                  </span>
                  {groupMode && <span className={`h-5 w-5 rounded-full border ${isSelected ? 'border-[#167b95] bg-[#167b95]' : 'border-gray-400'}`} />}
                </button>
              )
            })}
            {!loading && searchResult.length === 0 && <p className="px-3 py-8 text-center text-sm text-gray-500">No people found.</p>}
            {loading && <p className="px-3 py-8 text-center text-sm text-gray-500">Searching...</p>}
          </div>
        ) : userChat.length ? (
          <div className="p-2">
            {userChat.map((chat) => {
              const participants = chat.users || []
              const otherUser = participants.find((user) => user._id !== userDetails?._id)
              const title = chat.isGroupChat ? chat.chatName || 'Group chat' : otherUser?.username || 'Conversation'
              const isOnline = !chat.isGroupChat && Boolean(onlineUsers[otherUser?._id])
              const latestMessage = chat.latestMessage
              const latestSenderId = latestMessage?.senderId?._id || latestMessage?.senderId
              const preview = typingByChat[chat._id]
                ? typingByChat[chat._id]
                : latestMessage?.deletedForEveryone
                ? 'Message unsent'
                : latestMessage?.audio
                ? `${String(latestSenderId) === String(userDetails?._id) ? 'You: ' : ''}Voice message`
                : latestMessage?.image
                ? `${String(latestSenderId) === String(userDetails?._id) ? 'You: ' : ''}Photo`
                : latestMessage?.content
                ? `${String(latestSenderId) === String(userDetails?._id) ? 'You: ' : ''}${latestMessage.content}`
                : chat.isGroupChat ? `${participants.length} members` : 'Start a conversation'

              return (
                <div key={chat._id} className="group relative">
                  <button
                    type="button"
                    onClick={() => { setSelectedChat(chat); setChatMenuId(null); }}
                    className={`flex w-full items-center gap-3 rounded-lg py-3 pl-3 pr-10 text-left transition ${selectedChat?._id === chat._id ? 'bg-[#66c2dd]/15' : 'hover:bg-gray-100 dark:hover:bg-gray-900'}`}
                  >
                    <span className="relative h-11 w-11 shrink-0">
                      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                        {chat.isGroupChat ? <FaUsers aria-hidden="true" /> : <img src={otherUser?.profile || userImg} alt="" className="h-full w-full object-cover" />}
                      </span>
                      {isOnline && <span aria-hidden="true" className="absolute -bottom-px -right-px h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-950" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1 truncate text-sm font-semibold">
                          {chat.isPinned && <FiBookmark aria-label="Pinned conversation" className="shrink-0 text-[#167b95]" />}
                          <span className="truncate">{title}</span>
                        </span>
                        {isOnline && <span className="shrink-0 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Active</span>}
                      </span>
                      <span className={`mt-0.5 flex items-center justify-between gap-2 text-xs ${chat.unreadCount ? 'font-semibold text-gray-800 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}>
                        <span className={`block truncate ${typingByChat[chat._id] ? 'italic text-emerald-600 dark:text-emerald-400' : ''}`}>{preview}</span>
                        {chat.unreadCount > 0 && <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#167b95] px-1.5 text-[10px] font-bold text-white">{chat.unreadCount > 99 ? '99+' : chat.unreadCount}</span>}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatMenuId((id) => id === chat._id ? null : chat._id)}
                    aria-label={`Conversation options for ${title}`}
                    aria-expanded={chatMenuId === chat._id}
                    data-chat-menu
                    className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-500 opacity-100 shadow-sm focus-visible:ring-2 focus-visible:ring-[#66c2dd] dark:bg-gray-900/90 dark:text-gray-300 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <FiMoreVertical aria-hidden="true" />
                  </button>
                  {chatMenuId === chat._id && (
                    <div data-chat-menu className="absolute right-2 top-[calc(100%-4px)] z-30 w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-xl dark:border-gray-700 dark:bg-gray-900">
                      <button type="button" onClick={() => handleToggleChatPin(chat)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800">
                        <FiBookmark aria-hidden="true" />{chat.isPinned ? 'Unpin chat' : 'Pin chat'}
                      </button>
                      <button type="button" onClick={() => handleDeleteChat(chat)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">
                        <FiTrash2 aria-hidden="true" />Delete chat for me
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <FaUsers className="mx-auto mb-3 text-2xl text-gray-400" aria-hidden="true" />
            <p className="text-sm font-semibold">No conversations yet</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Search for someone or create a group to get started.</p>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Leftside;
