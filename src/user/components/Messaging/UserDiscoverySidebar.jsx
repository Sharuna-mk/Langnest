// === FILE 1 ===
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FiSearch, FiX, FiMessageCircle, FiUserPlus, FiUserCheck, FiClock, FiCheck, FiXCircle } from 'react-icons/fi';
import { HiOutlineUserGroup } from 'react-icons/hi';
import { RiUserFollowLine } from 'react-icons/ri';
import Avatar from '../ui/Avatar';
import {
  useSearchUsersQuery,
  useGetSuggestedUsersQuery,
  useGetConnectionRequestsQuery,
  useFollowUserMutation,
  useUnfollowUserMutation,
  useSendConnectionRequestMutation,
  useRespondToConnectionRequestMutation,
} from '../../../store/api/userApi';
import { useAccessChatMutation } from '../../../store/api/chatApi';
import { setSelectedConversation } from '../../../store/slices/chatSlice';
import { selectCurrentUser } from '../../../store/slices/authSlice';
import { selectIsUserOnline } from '../../../store/slices/chatSlice';

// ---- SearchUserCard --------------------------------------------------------

function SearchUserCard({ user, onMessage, currentUser }) {
  const dispatch = useDispatch();
  const [followUser, { isLoading: isFollowLoading }] = useFollowUserMutation();
  const [unfollowUser, { isLoading: isUnfollowLoading }] = useUnfollowUserMutation();
  const [accessChat, { isLoading: isChatLoading }] = useAccessChatMutation();

  const isOnlineSelector = useCallback(selectIsUserOnline(user._id), [user._id]);
  const isOnline = useSelector(isOnlineSelector);

  const isFollowing = currentUser?.following?.includes(user._id);
  const isFollower = currentUser?.followers?.includes(user._id);

  const handleFollowToggle = async () => {
    try {
      if (isFollowing) {
        await unfollowUser(user._id).unwrap();
      } else {
        await followUser(user._id).unwrap();
      }
    } catch (err) {
      console.error('Follow toggle failed:', err);
    }
  };

  const handleMessage = async () => {
    try {
      const chat = await accessChat({ userId: user._id }).unwrap();
      dispatch(setSelectedConversation(chat));
      if (onMessage) onMessage();
    } catch (err) {
      console.error('Access chat failed:', err);
    }
  };

  return (
    <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-colors group">
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <Avatar src={user.profilePic} alt={user.username} size="md" />
        {isOnline && (
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full" />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-sm text-gray-900 dark:text-white truncate max-w-[120px]">
            {user.fullName || user.name || user.username}
          </span>
          {isFollower && !isFollowing && (
            <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded-full">
              Follows you
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">@{user.username}</p>
        {user.bio && (
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 line-clamp-1">{user.bio}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleFollowToggle}
          disabled={isFollowLoading || isUnfollowLoading}
          className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 ${
            isFollowing
              ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-red-100 dark:hover:bg-red-900/30 hover:text-red-600'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isFollowLoading || isUnfollowLoading ? (
            <span className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
          ) : isFollowing ? (
            <FiUserCheck size={12} />
          ) : (
            <FiUserPlus size={12} />
          )}
          {isFollowing ? 'Following' : 'Follow'}
        </button>
        <button
          onClick={handleMessage}
          disabled={isChatLoading}
          className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg font-medium bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
        >
          {isChatLoading ? (
            <span className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <FiMessageCircle size={12} />
          )}
        </button>
      </div>
    </div>
  );
}

// ---- ConnectionRequestCard -------------------------------------------------

function ConnectionRequestCard({ request }) {
  const [respond, { isLoading }] = useRespondToConnectionRequestMutation();

  const sender = request.sender || request.from || request.user || {};

  const handleAccept = () => respond({ userId: sender._id, action: 'accept' });
  const handleDecline = () => respond({ userId: sender._id, action: 'reject' });

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40">
      <div className="relative flex-shrink-0">
        <Avatar src={sender.profilePic} alt={sender.username} size="md" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">
          {sender.fullName || sender.name || sender.username}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">@{sender.username}</p>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          onClick={handleAccept}
          disabled={isLoading}
          className="p-1.5 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors disabled:opacity-50"
          title="Accept"
        >
          <FiCheck size={14} />
        </button>
        <button
          onClick={handleDecline}
          disabled={isLoading}
          className="p-1.5 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-red-100 dark:hover:bg-red-900/30 hover:text-red-600 transition-colors disabled:opacity-50"
          title="Decline"
        >
          <FiXCircle size={14} />
        </button>
      </div>
    </div>
  );
}

// ---- OnlineFriendBadge -----------------------------------------------------

function OnlineFriendBadge({ user, onMessage }) {
  const dispatch = useDispatch();
  const [accessChat, { isLoading }] = useAccessChatMutation();

  const handleMessage = async () => {
    try {
      const chat = await accessChat({ userId: user._id }).unwrap();
      dispatch(setSelectedConversation(chat));
      if (onMessage) onMessage();
    } catch (err) {
      console.error('Access chat failed:', err);
    }
  };

  return (
    <button
      onClick={handleMessage}
      disabled={isLoading}
      className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-colors disabled:opacity-50 min-w-[56px]"
      title={user.fullName || user.username}
    >
      <div className="relative">
        <Avatar src={user.profilePic} alt={user.username} size="sm" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full" />
      </div>
      <span className="text-[10px] text-gray-600 dark:text-gray-400 truncate w-full text-center">
        {(user.fullName || user.username || '').split(' ')[0]}
      </span>
    </button>
  );
}

// ---- Section Header --------------------------------------------------------

function SectionHeader({ icon: Icon, title, count }) {
  return (
    <div className="flex items-center gap-2 px-1 mb-2">
      <Icon size={14} className="text-gray-500 dark:text-gray-400 flex-shrink-0" />
      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
        {title}
      </span>
      {count !== undefined && count > 0 && (
        <span className="ml-auto text-[10px] bg-blue-600 text-white rounded-full px-1.5 py-0.5 font-bold">
          {count}
        </span>
      )}
    </div>
  );
}

// ---- Main Component --------------------------------------------------------

function UserDiscoverySidebar({ onClose }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const onlineUsers = useSelector((state) => state.chat.onlineUsers);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // RTK Query hooks
  const {
    data: searchData,
    isFetching: isSearchFetching,
  } = useSearchUsersQuery(
    { q: debouncedQuery, limit: 10 },
    { skip: !debouncedQuery }
  );

  const {
    data: suggestedData,
    isLoading: isSuggestedLoading,
  } = useGetSuggestedUsersQuery(undefined, { skip: !!debouncedQuery });

  const {
    data: requestsData,
    isLoading: isRequestsLoading,
  } = useGetConnectionRequestsQuery(undefined, { skip: !!debouncedQuery });

  const searchResults = searchData?.users || searchData || [];
  const suggestedUsers = suggestedData?.users || suggestedData || [];
  const connectionRequests = requestsData?.incoming || requestsData || [];
  const outgoingRequests = requestsData?.outgoing || [];

  // Online friends: users in following list who are online
  const onlineFriends = (currentUser?.following || [])
    .map((id) => {
      const uid = typeof id === 'object' ? id._id : id;
      const userData = typeof id === 'object' ? id : null;
      return { uid, userData };
    })
    .filter(({ uid }) => onlineUsers[uid]?.isOnline)
    .map(({ uid, userData }) => userData || { _id: uid })
    .slice(0, 10);

  const clearSearch = () => {
    setQuery('');
    setDebouncedQuery('');
    inputRef.current?.focus();
  };

  // Skeleton placeholder
  const SkeletonRow = () => (
    <div className="flex items-center gap-3 p-3 animate-pulse">
      <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#111928] rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800">
        <h2 className="font-bold text-base text-gray-900 dark:text-white">Discover People</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <FiX size={16} />
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="px-4 py-3">
        <div className="relative flex items-center">
          <FiSearch className="absolute left-3 text-gray-400" size={15} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people..."
            className="w-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 text-sm rounded-xl pl-9 pr-8 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
          />
          {query && (
            <button
              onClick={clearSearch}
              className="absolute right-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
            >
              <FiX size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-5 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700">

        {/* --- SEARCH RESULTS --- */}
        {debouncedQuery && (
          <div>
            <SectionHeader icon={FiSearch} title="Search Results" />
            {isSearchFetching ? (
              <>
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </>
            ) : searchResults.length === 0 ? (
              <div className="text-center py-6 text-sm text-gray-400 dark:text-gray-500">
                No users found for &quot;{debouncedQuery}&quot;
              </div>
            ) : (
              <div className="space-y-0.5">
                {searchResults.map((user) => (
                  <SearchUserCard
                    key={user._id}
                    user={user}
                    currentUser={currentUser}
                    onMessage={onClose}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- NO SEARCH MODE --- */}
        {!debouncedQuery && (
          <>
            {/* Online Friends */}
            {onlineFriends.length > 0 && (
              <div>
                <SectionHeader icon={RiUserFollowLine} title="Online Now" count={onlineFriends.length} />
                <div className="flex gap-1 flex-wrap">
                  {onlineFriends.map((user) => (
                    <OnlineFriendBadge key={user._id} user={user} onMessage={onClose} />
                  ))}
                </div>
              </div>
            )}

            {/* Connection Requests */}
            {!isRequestsLoading && connectionRequests.length > 0 && (
              <div>
                <SectionHeader
                  icon={HiOutlineUserGroup}
                  title="Connection Requests"
                  count={connectionRequests.length}
                />
                <div className="space-y-2">
                  {connectionRequests.map((req) => (
                    <ConnectionRequestCard key={req._id || req.sender?._id} request={req} />
                  ))}
                </div>
              </div>
            )}

            {/* Outgoing Pending Requests */}
            {outgoingRequests.length > 0 && (
              <div>
                <SectionHeader icon={FiClock} title="Pending Requests" />
                <div className="space-y-0.5">
                  {outgoingRequests.map((req) => {
                    const receiver = req.receiver || req.to || req.user || {};
                    return (
                      <div
                        key={req._id || receiver._id}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                      >
                        <Avatar src={receiver.profilePic} alt={receiver.username} size="md" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">
                            {receiver.fullName || receiver.name || receiver.username}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            @{receiver.username}
                          </p>
                        </div>
                        <span className="flex-shrink-0 text-[10px] font-semibold bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 px-2 py-0.5 rounded-full border border-yellow-200 dark:border-yellow-800/50">
                          Pending
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Suggested Users */}
            <div>
              <SectionHeader icon={FiUserPlus} title="Suggested for You" />
              {isSuggestedLoading ? (
                <>
                  <SkeletonRow />
                  <SkeletonRow />
                  <SkeletonRow />
                  <SkeletonRow />
                </>
              ) : suggestedUsers.length === 0 ? (
                <div className="text-center py-6 text-sm text-gray-400 dark:text-gray-500">
                  No suggestions available
                </div>
              ) : (
                <div className="space-y-0.5">
                  {suggestedUsers.map((user) => (
                    <SearchUserCard
                      key={user._id}
                      user={user}
                      currentUser={currentUser}
                      onMessage={onClose}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default UserDiscoverySidebar;
