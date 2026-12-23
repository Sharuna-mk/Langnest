// === FILE 2 ===
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  FiUserPlus,
  FiUserCheck,
  FiMessageCircle,
  FiMoreHorizontal,
  FiUsers,
  FiFlag,
  FiSlash,
  FiX,
  FiCheckCircle,
  FiClock,
} from 'react-icons/fi';
import { HiOutlineBriefcase, HiOutlineOfficeBuilding } from 'react-icons/hi';
import Avatar from '../ui/Avatar';
import {
  useFollowUserMutation,
  useUnfollowUserMutation,
  useSendConnectionRequestMutation,
  useRemoveConnectionMutation,
  useBlockUserMutation,
} from '../../../store/api/userApi';
import { useAccessChatMutation } from '../../../store/api/chatApi';
import { setSelectedConversation, selectIsUserOnline } from '../../../store/slices/chatSlice';
import { selectCurrentUser } from '../../../store/slices/authSlice';

// ---- Stat Pill -------------------------------------------------------------

function StatPill({ label, value }) {
  return (
    <div className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800/60 min-w-[60px]">
      <span className="text-base font-bold text-gray-900 dark:text-white leading-none">
        {typeof value === 'number' ? (value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value) : value ?? 0}
      </span>
      <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">{label}</span>
    </div>
  );
}

// ---- Skills Tags -----------------------------------------------------------

function SkillsTags({ skills = [], max = 5 }) {
  const visible = skills.slice(0, max);
  const extra = skills.length - max;
  return (
    <div className="flex flex-wrap gap-1.5">
      {visible.map((skill, i) => (
        <span
          key={i}
          className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-medium border border-blue-200 dark:border-blue-800/50"
        >
          {skill}
        </span>
      ))}
      {extra > 0 && (
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-medium border border-gray-200 dark:border-gray-700">
          +{extra} more
        </span>
      )}
    </div>
  );
}

// ---- More Menu -------------------------------------------------------------

function MoreMenu({ userId, onClose }) {
  const [blockUser, { isLoading: isBlocking }] = useBlockUserMutation();
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleBlock = async () => {
    try {
      await blockUser(userId).unwrap();
      onClose();
    } catch (err) {
      console.error('Block failed:', err);
    }
  };

  const handleReport = () => {
    // Report flow — placeholder
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className="absolute right-0 top-full mt-1 z-50 w-44 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden"
    >
      <button
        onClick={handleBlock}
        disabled={isBlocking}
        className="flex items-center gap-2.5 w-full px-4 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
      >
        <FiSlash size={14} />
        {isBlocking ? 'Blocking...' : 'Block User'}
      </button>
      <button
        onClick={handleReport}
        className="flex items-center gap-2.5 w-full px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border-t border-gray-100 dark:border-gray-800"
      >
        <FiFlag size={14} />
        Report
      </button>
    </div>
  );
}

// ---- Main Component --------------------------------------------------------

/**
 * UserProfileCard
 *
 * Props:
 *  user        — user object (shape: _id, fullName/name, username, profilePic, bio,
 *                jobTitle, company, skills[], followers[], following[], connections[],
 *                mutualFollowers, mutualConnections, posts[], onlineStatus)
 *  compact     — boolean: smaller layout for sidebar usage
 *  onMessage   — optional callback after opening chat
 *  onClose     — optional callback to close containing modal/panel
 */
function UserProfileCard({ user = {}, compact = false, onMessage, onClose }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);

  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const [followUser, { isLoading: isFollowLoading }] = useFollowUserMutation();
  const [unfollowUser, { isLoading: isUnfollowLoading }] = useUnfollowUserMutation();
  const [sendConnectionRequest, { isLoading: isConnectLoading }] = useSendConnectionRequestMutation();
  const [removeConnection, { isLoading: isRemoveConnectLoading }] = useRemoveConnectionMutation();
  const [accessChat, { isLoading: isChatLoading }] = useAccessChatMutation();

  const isOnlineSelector = useCallback(selectIsUserOnline(user._id), [user._id]);
  const isOnlineFromStore = useSelector(isOnlineSelector);
  const isOnline = user.onlineStatus ?? isOnlineFromStore;

  const isFollowing = currentUser?.following?.includes(user._id);
  const isConnected = currentUser?.connections?.includes(user._id);

  // Determine connection request status from user object hints
  const hasSentRequest = user.connectionStatus === 'pending_sent';
  const hasReceivedRequest = user.connectionStatus === 'pending_received';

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

  const handleConnectToggle = async () => {
    try {
      if (isConnected) {
        await removeConnection(user._id).unwrap();
      } else if (!hasSentRequest) {
        await sendConnectionRequest(user._id).unwrap();
      }
    } catch (err) {
      console.error('Connect toggle failed:', err);
    }
  };

  const handleMessage = async () => {
    try {
      const chat = await accessChat({ userId: user._id }).unwrap();
      dispatch(setSelectedConversation(chat));
      if (onMessage) onMessage();
      if (onClose) onClose();
    } catch (err) {
      console.error('Access chat failed:', err);
    }
  };

  const followersCount = user.followers?.length ?? user.followersCount ?? 0;
  const followingCount = user.following?.length ?? user.followingCount ?? 0;
  const connectionsCount = user.connections?.length ?? user.connectionsCount ?? 0;
  const mutualFollowers = user.mutualFollowers ?? 0;
  const mutualConnections = user.mutualConnections ?? 0;
  const skills = user.skills || [];
  const displayName = user.fullName || user.name || user.username || 'Unknown User';

  // Connect button label/style
  const connectBtnConfig = isConnected
    ? { label: 'Connected', icon: FiCheckCircle, style: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/40 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 hover:border-red-200' }
    : hasSentRequest
    ? { label: 'Pending', icon: FiClock, style: 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-800/40 cursor-default' }
    : hasReceivedRequest
    ? { label: 'Accept', icon: FiUsers, style: 'bg-blue-600 text-white hover:bg-blue-700' }
    : { label: 'Connect', icon: FiUsers, style: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700' };

  const ConnectIcon = connectBtnConfig.icon;

  return (
    <div className={`bg-white dark:bg-[#111928] rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden ${compact ? 'w-full' : 'w-full max-w-sm'}`}>
      {/* Cover / Banner placeholder */}
      {!compact && (
        <div className="h-16 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 relative">
          {onClose && (
            <button
              onClick={onClose}
              className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/20 text-white hover:bg-black/40 transition-colors"
            >
              <FiX size={14} />
            </button>
          )}
        </div>
      )}

      <div className={`${compact ? 'p-4' : 'px-4 pb-4'}`}>
        {/* Avatar Row */}
        <div className={`flex items-end justify-between ${!compact ? '-mt-8 mb-3' : 'mb-3'}`}>
          <div className="relative">
            <Avatar
              src={user.profilePic}
              alt={displayName}
              size={compact ? 'lg' : 'xl'}
              ring
            />
            {isOnline && (
              <span className={`absolute bottom-0.5 right-0.5 ${compact ? 'w-3 h-3' : 'w-4 h-4'} bg-green-500 border-2 border-white dark:border-gray-900 rounded-full`} />
            )}
          </div>

          {/* Quick actions (top-right) */}
          <div className="relative flex items-center gap-1.5 pb-0.5">
            <button
              onClick={handleMessage}
              disabled={isChatLoading}
              className="p-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
              title="Message"
            >
              {isChatLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin block" />
              ) : (
                <FiMessageCircle size={16} />
              )}
            </button>
            <div className="relative">
              <button
                onClick={() => setShowMoreMenu((v) => !v)}
                className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                title="More options"
              >
                <FiMoreHorizontal size={16} />
              </button>
              {showMoreMenu && (
                <MoreMenu userId={user._id} onClose={() => setShowMoreMenu(false)} />
              )}
            </div>
          </div>
        </div>

        {/* Identity */}
        <div className="mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-base text-gray-900 dark:text-white leading-tight">
              {displayName}
            </h3>
            {isOnline && (
              <span className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-1.5 py-0.5 rounded-full font-medium">
                Online
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">@{user.username}</p>

          {(user.jobTitle || user.company) && (
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              {user.jobTitle && (
                <span className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300">
                  <HiOutlineBriefcase size={12} className="flex-shrink-0 text-gray-400" />
                  {user.jobTitle}
                </span>
              )}
              {user.company && (
                <span className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300">
                  <HiOutlineOfficeBuilding size={12} className="flex-shrink-0 text-gray-400" />
                  {user.company}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bio */}
        {user.bio && (
          <p className={`text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-3 ${compact ? 'line-clamp-2' : 'line-clamp-3'}`}>
            {user.bio}
          </p>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="mb-3">
            <SkillsTags skills={skills} max={5} />
          </div>
        )}

        {/* Stats */}
        <div className="flex gap-2 mb-3 flex-wrap">
          <StatPill label="Followers" value={followersCount} />
          <StatPill label="Following" value={followingCount} />
          <StatPill label="Connections" value={connectionsCount} />
        </div>

        {/* Mutual info */}
        {(mutualFollowers > 0 || mutualConnections > 0) && (
          <div className="flex items-center gap-1 mb-3 text-xs text-gray-500 dark:text-gray-400">
            <FiUsers size={11} className="flex-shrink-0" />
            <span>
              {mutualFollowers > 0 && `${mutualFollowers} mutual follower${mutualFollowers !== 1 ? 's' : ''}`}
              {mutualFollowers > 0 && mutualConnections > 0 && ' · '}
              {mutualConnections > 0 && `${mutualConnections} mutual connection${mutualConnections !== 1 ? 's' : ''}`}
            </span>
          </div>
        )}

        {/* Action Buttons Row */}
        <div className="flex gap-2 flex-wrap">
          {/* Follow */}
          <button
            onClick={handleFollowToggle}
            disabled={isFollowLoading || isUnfollowLoading}
            className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-semibold transition-colors disabled:opacity-50 flex-1 justify-center ${
              isFollowing
                ? 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 hover:border-red-200'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isFollowLoading || isUnfollowLoading ? (
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : isFollowing ? (
              <FiUserCheck size={13} />
            ) : (
              <FiUserPlus size={13} />
            )}
            {isFollowing ? 'Following' : 'Follow'}
          </button>

          {/* Connect */}
          <button
            onClick={hasSentRequest ? undefined : handleConnectToggle}
            disabled={isConnectLoading || isRemoveConnectLoading || hasSentRequest}
            className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-semibold transition-colors disabled:opacity-50 flex-1 justify-center ${connectBtnConfig.style}`}
          >
            {isConnectLoading || isRemoveConnectLoading ? (
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <ConnectIcon size={13} />
            )}
            {connectBtnConfig.label}
          </button>
        </div>

        {/* Recent Activity Placeholder */}
        {!compact && (
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">
              Recent Activity
            </p>
            {user.posts && user.posts.length > 0 ? (
              <div className="space-y-1.5">
                {user.posts.slice(0, 2).map((post, i) => (
                  <div key={post._id || i} className="text-xs text-gray-600 dark:text-gray-300 line-clamp-1 bg-gray-50 dark:bg-gray-800/40 px-3 py-2 rounded-lg">
                    {post.content || post.title || 'Shared an update'}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="h-7 rounded-lg bg-gray-100 dark:bg-gray-800/60 animate-pulse" />
                <div className="h-7 rounded-lg bg-gray-100 dark:bg-gray-800/60 animate-pulse w-4/5" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default UserProfileCard;
