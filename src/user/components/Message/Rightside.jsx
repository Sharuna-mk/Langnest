import React, { useEffect, useRef, useState } from "react";
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { IoIosInformationCircleOutline } from "react-icons/io";
import { IoSend } from "react-icons/io5";
import { FiArrowLeft, FiBookmark, FiCornerUpLeft, FiEdit2, FiFlag, FiImage, FiLogOut, FiMic, FiSlash, FiSquare, FiTrash2, FiUsers, FiX } from "react-icons/fi";
import { toast } from 'sonner';
import { addGroupMembersAPI, blockUserAPI, clearChatAPI, deleteMessageAPI, editMessageAPI, fetchMessagesAPI, leaveGroupAPI, markChatReadAPI, removeGroupMemberAPI, reportChatUserAPI, searchUserAPI, sendMessageAPI, setMessagePinnedAPI, setMessageReactionAPI, unblockUserAPI } from "../../../services/allAPI";
import { ConfirmDialog, ReportDialog } from './SafetyDialogs';
import { useSocket } from "../../../context/socketHooks";
import userImg from '../../../assets/user.webp';

function getMinuteKey(timestamp) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}-${date.getMinutes()}`;
}

// Text messages can be edited for 15 minutes (the server enforces the same rule)
const EDIT_WINDOW_MS = 15 * 60 * 1000;
function canEditOwnMessage(msg) {
  if (!msg || msg.deletedForEveryone || !msg.content || msg.image || msg.audio) return false;
  return Date.now() - new Date(msg.createdAt).getTime() <= EDIT_WINDOW_MS;
}

// Avatar + name in the chat header; a link to the profile in 1:1 chats, plain in groups
function HeaderIdentity({ to, label, children }) {
  const className = 'flex min-w-0 flex-1 items-center gap-3';
  if (!to) return <div className={className}>{children}</div>;
  return (
    <Link to={to} aria-label={label} title="View profile" className={`${className} rounded-lg transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[#66c2dd]`}>
      {children}
    </Link>
  );
}

function Rightside({ selectedChat, setSelectedChat, onlineUsers = {}, onChatUpdated, onChatRead, onChatFlags, onChatRemoved }) {
  const socket = useSocket();

  const [userinfo, setUserInfo] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [token, setToken] = useState("");
  const [userDetails, setUserDetails] = useState(null);
  const [typingUserId, setTypingUserId] = useState(null);
  const [showAllTimestamps, setShowAllTimestamps] = useState(false);
  const [activeMessageMenuId, setActiveMessageMenuId] = useState(null);
  const [messageMenuPosition, setMessageMenuPosition] = useState({ x: 0, y: 0 });
  const [isTouchActionMenu, setIsTouchActionMenu] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState([]);
  const [replyToMessage, setReplyToMessage] = useState(null);
  const [messageActionError, setMessageActionError] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [memberResults, setMemberResults] = useState([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [addingMembers, setAddingMembers] = useState(false);
  const [editingMessage, setEditingMessage] = useState(null);
  const [showPinned, setShowPinned] = useState(false);
  const [highlightId, setHighlightId] = useState(null);
  const highlightTimer = useRef(null);
  const [dialog, setDialog] = useState(null); // { type: 'block' | 'unblock' | 'clear' | 'report', message? }
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');

  const scrollRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const imageInputRef = useRef(null);
  const recorderRef = useRef(null);
  const recordingStreamRef = useRef(null);
  const recordingChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const ignoreRecordingRef = useRef(false);
  const longPressTimeoutRef = useRef(null);
 
  // Load user + token
  useEffect(() => {
    const userToken = sessionStorage.getItem("token");
    const user = sessionStorage.getItem("userDetails");

    if (userToken && user) {
      setToken(userToken);
      setUserDetails(JSON.parse(user));
    }
  }, []);

  // Fetch messages when the selected conversation changes.
  useEffect(() => {
    if (!token || !selectedChat?._id) return;

    let isCurrent = true;
    const fetchMessages = async () => {
      setMessages([]);
      setLoading(true);
      setError('');
      try {
        const reqHeader = { Authorization: `Bearer ${token}` };
        const res = await fetchMessagesAPI(selectedChat._id, reqHeader);
        if (isCurrent) setMessages(Array.isArray(res.data) ? res.data : []);
      } catch (fetchError) {
        if (isCurrent) setError(fetchError.response?.data?.message || 'Could not load messages.');
      } finally {
        if (isCurrent) setLoading(false);
      }
    };

    fetchMessages();
    return () => { isCurrent = false; };
  }, [token, selectedChat?._id]);

  useEffect(() => {
    setActiveMessageMenuId(null);
    setSelectionMode(false);
    setSelectedMessageIds([]);
    setReplyToMessage(null);
    setEditingMessage(null);
    setDialog(null);
    setShowPinned(false);
    setShowAllTimestamps(false);
  }, [selectedChat?._id]);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  // Join chat room
  useEffect(() => {
    if (!socket || !selectedChat?._id || !token) return;
    socket.emit("join-chat", selectedChat._id);
  }, [socket, selectedChat?._id, token]);

  // Socket listeners
  useEffect(() => {
    if (!socket || !selectedChat?._id) return;

    const handleMessageReceived = (newMessage) => {
      const chatId = newMessage.chat?._id || newMessage.chat;
      if (String(chatId) !== String(selectedChat._id)) return;
      setMessages((previous) => previous.some((item) => item._id === newMessage._id)
        ? previous
        : [...previous, newMessage]);
      const senderId = newMessage.senderId?._id || newMessage.senderId;
      if (String(senderId) !== String(userDetails?._id)) {
        markChatReadAPI(selectedChat._id, { Authorization: `Bearer ${token}` })
          .then((response) => {
            if (!response?.response) onChatRead?.(selectedChat._id);
          })
          .catch((readError) => console.error('Unable to mark chat read', readError));
      }
    };
    const handleMessageUpdated = ({ message: updatedMessage }) => {
      if (!updatedMessage) return;
      setMessages((previous) => previous.map((message) => (
        message._id === updatedMessage._id ? { ...message, ...updatedMessage } : message
      )));
    };
    const handleMessageHidden = ({ messageId, userId }) => {
      if (String(userId) === String(userDetails?._id)) {
        setMessages((previous) => previous.filter((message) => message._id !== messageId));
      }
    };
    const handleMessagePinUpdated = ({ messageId, isPinned }) => {
      setMessages((previous) => previous.map((message) => message._id === messageId ? { ...message, isPinned } : message));
    };
    const handleTyping = (event) => {
      if (String(event.chatId) === String(selectedChat._id) && String(event.userId) !== String(userDetails?._id)) {
        setTypingUserId(event.userId);
      }
    };
    const handleStopTyping = (event) => {
      if (String(event.chatId) === String(selectedChat._id)) setTypingUserId(null);
    };

    socket.on("receive-message", handleMessageReceived);
    socket.on('message-updated', handleMessageUpdated);
    socket.on('message-hidden', handleMessageHidden);
    socket.on('message-pin-updated', handleMessagePinUpdated);
    socket.on("typing", handleTyping);
    socket.on("stop-typing", handleStopTyping);

    return () => {
      socket.off("receive-message", handleMessageReceived);
      socket.off('message-updated', handleMessageUpdated);
      socket.off('message-hidden', handleMessageHidden);
      socket.off('message-pin-updated', handleMessagePinUpdated);
      socket.off("typing", handleTyping);
      socket.off("stop-typing", handleStopTyping);
    };
  }, [socket, selectedChat?._id, token, userDetails?._id, onChatRead]);

  const submitEdit = async () => {
    const content = message.trim();
    if (!content || !editingMessage || sending) return;
    setSending(true);
    setError('');
    const response = await editMessageAPI(editingMessage._id, content, { Authorization: `Bearer ${token}` });
    setSending(false);
    if (response?.response) {
      setError(response.response.data?.message || 'Could not edit this message.');
      return;
    }
    setMessages((previous) => previous.map((item) => item._id === editingMessage._id ? { ...item, ...response.data } : item));
    setEditingMessage(null);
    setMessage('');
  };

  const startEdit = (msg) => {
    setEditingMessage(msg);
    setReplyToMessage(null);
    setSelectedImage(null);
    setMessage(msg.content || '');
    setActiveMessageMenuId(null);
    setError('');
  };

  const cancelEdit = () => {
    setEditingMessage(null);
    setMessage('');
    setError('');
  };

  const handleSendMessage = async (event, attachmentOverride = null, attachmentName = 'voice-note.webm') => {
    event?.preventDefault();
    if (editingMessage) {
      await submitEdit();
      return;
    }
    const content = message.trim();
    const attachment = attachmentOverride || selectedImage;
    if ((!content && !attachment) || !selectedChat?._id || sending) return;

    setSending(true);
    setError('');

    try {
      const reqHeader = { Authorization: `Bearer ${token}` };
      let reqBody = { chatId: selectedChat._id, content };
      if (replyToMessage?._id) reqBody.replyToId = replyToMessage._id;
      if (attachment) {
        reqBody = new FormData();
        reqBody.append('chatId', selectedChat._id);
        if (content) reqBody.append('content', content);
        if (replyToMessage?._id) reqBody.append('replyToId', replyToMessage._id);
        reqBody.append('attachment', attachment, attachment.name || attachmentName);
      }

      const response = await sendMessageAPI(reqBody, reqHeader);
      if (response?.response) {
        const uploadError = new Error(response.response.data?.message || 'Message could not be sent.');
        uploadError.status = response.response.status;
        throw uploadError;
      }
      const newMessage = response.data;
      if (!newMessage?._id) throw new Error('Message could not be sent.');

      setMessages((previous) => previous.some((item) => item._id === newMessage._id)
        ? previous
        : [...previous, newMessage]);
      setMessage('');
      setReplyToMessage(null);
      if (!attachmentOverride) {
        setSelectedImage(null);
        if (imageInputRef.current) imageInputRef.current.value = '';
      }
      socket?.emit('stop-typing', selectedChat._id);
    } catch (sendError) {
      const status = sendError.status || sendError.response?.status;
      const messageError = attachment && status >= 500
        ? 'The server could not process this attachment. Redeploy the backend with message attachment support and verify its Cloudinary configuration.'
        : sendError.response?.data?.message || sendError.message || 'Message could not be sent. Your draft is still here.';
      setError(messageError);
    } finally {
      setSending(false);
    }
  };

  const handleToggleRecording = async () => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Voice recording is not supported in this browser.');
      return;
    }

    try {
      setError('');
      ignoreRecordingRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recordingStreamRef.current = stream;
      recordingChunksRef.current = [];

      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data);
      });
      recorder.addEventListener('stop', async () => {
        clearInterval(recordingTimerRef.current);
        setIsRecording(false);
        recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        recorderRef.current = null;
        if (ignoreRecordingRef.current) return;

        const audioBlob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (!audioBlob.size) {
          setError('The voice note is empty. Please record again.');
          return;
        }
        await handleSendMessage(null, audioBlob, `voice-note-${Date.now()}.webm`);
      });

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      const startedAt = Date.now();
      recordingTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setRecordingSeconds(elapsed);
        if (elapsed >= 120 && recorder.state === 'recording') recorder.stop();
      }, 500);
    } catch {
      setError('Microphone access was denied or is unavailable.');
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      event.target.value = '';
      return;
    }
    setError('');
    setSelectedImage(file);
  };

  const handleTyping = (event) => {
    const value = event.target.value;
    setMessage(value);

    if (!socket || !selectedChat?._id || !socket.connected) return;

    socket.emit("typing", selectedChat._id);

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop-typing", selectedChat._id);
    }, 1000);
  };

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUserId]);

  useEffect(() => () => clearTimeout(typingTimeoutRef.current), []);

  useEffect(() => () => {
    clearInterval(recordingTimerRef.current);
    ignoreRecordingRef.current = true;
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const participants = selectedChat?.users || [];
  const isGroupChat = Boolean(selectedChat?.isGroupChat);
  const otherUser = participants.find((user) => String(user._id) !== String(userDetails?._id));
  const isOtherUserOnline = Boolean(onlineUsers[String(otherUser?._id)]);
  const typingUser = participants.find((user) => String(user._id) === String(typingUserId));
  const blockedByMe = !isGroupChat && Boolean(selectedChat?.blockedByMe);
  const chatLocked = !isGroupChat && Boolean(selectedChat?.isBlocked);
  const isGroupAdmin = isGroupChat && String(selectedChat?.groupAdmin?._id || selectedChat?.groupAdmin) === String(userDetails?._id);

  useEffect(() => {
    const query = memberQuery.trim();
    if (!userinfo || !isGroupChat || query.length < 2 || !token) {
      setMemberResults([]);
      return undefined;
    }

    let isCurrent = true;
    const timer = setTimeout(async () => {
      setMemberLoading(true);
      setMemberError('');
      try {
        const response = await searchUserAPI(query, { Authorization: `Bearer ${token}` });
        const existingIds = new Set((selectedChat?.users || []).map((user) => String(user._id)));
        if (isCurrent) setMemberResults((response.data || []).filter((user) => !existingIds.has(String(user._id))));
      } catch (searchError) {
        if (isCurrent) setMemberError(searchError.response?.data?.message || 'Could not search for people.');
      } finally {
        if (isCurrent) setMemberLoading(false);
      }
    }, 250);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [memberQuery, userinfo, isGroupChat, token, selectedChat?._id, selectedChat?.users]);

  const addSelectedMembers = async () => {
    if (!selectedChat?._id || selectedMemberIds.length === 0 || addingMembers) return;
    setAddingMembers(true);
    setMemberError('');
    try {
      const response = await addGroupMembersAPI(
        selectedChat._id,
        { userIds: selectedMemberIds },
        { Authorization: `Bearer ${token}` }
      );
      setSelectedChat(response.data);
      onChatUpdated?.(response.data);
      setSelectedMemberIds([]);
      setMemberQuery('');
      setMemberResults([]);
    } catch (addError) {
      setMemberError(addError.response?.data?.message || 'Could not add selected members.');
    } finally {
      setAddingMembers(false);
    }
  };

  const closeDialog = () => {
    setDialog(null);
    setDialogError('');
  };

  const reqHeader = { Authorization: `Bearer ${token}` };

  const confirmBlockToggle = async () => {
    if (!otherUser?._id || !selectedChat?._id) return;
    const blocking = dialog.type === 'block';
    setDialogBusy(true);
    const response = blocking ? await blockUserAPI(otherUser._id, reqHeader) : await unblockUserAPI(otherUser._id, reqHeader);
    setDialogBusy(false);
    if (response?.response) {
      toast.error(response.response.data?.message || 'Could not update the block. Try again.');
      closeDialog();
      return;
    }
    onChatFlags?.(selectedChat._id, blocking
      ? { blockedByMe: true, isBlocked: true }
      : { blockedByMe: false, isBlocked: Boolean(response.data?.isBlocked) });
    toast.success(blocking ? `Blocked ${otherUser.username || 'user'}` : `Unblocked ${otherUser.username || 'user'}`);
    closeDialog();
  };

  const confirmClear = async () => {
    if (!selectedChat?._id) return;
    setDialogBusy(true);
    const response = await clearChatAPI(selectedChat._id, reqHeader);
    setDialogBusy(false);
    if (response?.response) {
      toast.error(response.response.data?.message || 'Could not clear this chat. Try again.');
    } else {
      setMessages([]);
      setSelectedMessageIds([]);
      toast.success('Chat cleared for you');
    }
    closeDialog();
  };

  const submitReport = async (reason, details) => {
    const reported = dialog?.message;
    const targetUserId = reported ? (reported.senderId?._id || reported.senderId) : otherUser?._id;
    if (!targetUserId || !selectedChat?._id) return;
    setDialogBusy(true);
    setDialogError('');
    const response = await reportChatUserAPI({
      targetUserId,
      chatId: selectedChat._id,
      messageId: reported?._id,
      reason,
      details
    }, reqHeader);
    setDialogBusy(false);
    if (response?.response) {
      setDialogError(response.response.data?.message || 'Could not send the report. Try again.');
      return;
    }
    toast.success('Report sent. Thank you for letting us know.');
    closeDialog();
  };

  const pinnedMessages = messages.filter((item) => item.isPinned && !item.deletedForEveryone);

  // Scroll to a pinned message in the chat and flash it so it is easy to spot
  const jumpToMessage = (messageId) => {
    setShowPinned(false);
    requestAnimationFrame(() => {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById(`msg-${messageId}`)?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      setHighlightId(messageId);
      clearTimeout(highlightTimer.current);
      highlightTimer.current = setTimeout(() => setHighlightId(null), 2000);
    });
  };

  useEffect(() => () => clearTimeout(highlightTimer.current), []);

  // Escape closes whichever side panel is open
  useEffect(() => {
    if (!showPinned && !userinfo) return undefined;
    const onKey = (event) => {
      if (event.key !== 'Escape' || dialog || activeMessageMenuId) return;
      setShowPinned(false);
      setUserInfo(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showPinned, userinfo, dialog, activeMessageMenuId]);

  // A chat with nothing pinned has no panel to show
  useEffect(() => {
    if (showPinned && pinnedMessages.length === 0) setShowPinned(false);
  }, [showPinned, pinnedMessages.length]);

  const confirmRemoveMember = async () => {
    const member = dialog?.member;
    if (!member?._id || !selectedChat?._id) return;
    setDialogBusy(true);
    const response = await removeGroupMemberAPI(selectedChat._id, member._id, reqHeader);
    setDialogBusy(false);
    if (response?.response) {
      toast.error(response.response.data?.message || 'Could not remove this member. Try again.');
    } else {
      setSelectedChat(response.data);
      onChatUpdated?.(response.data);
      toast.success(`Removed ${member.username || 'member'}`);
    }
    closeDialog();
  };

  const confirmLeaveGroup = async () => {
    if (!selectedChat?._id) return;
    const chatId = selectedChat._id;
    setDialogBusy(true);
    const response = await leaveGroupAPI(chatId, reqHeader);
    setDialogBusy(false);
    if (response?.response) {
      toast.error(response.response.data?.message || 'Could not leave this group. Try again.');
      closeDialog();
      return;
    }
    closeDialog();
    setUserInfo(false);
    onChatRemoved?.(chatId);
    setSelectedChat(null);
    toast.success('You left the group');
  };

  const handleMessageReaction = async (message, emoji) => {
    const currentReaction = (message.reactions || []).find((reaction) => String(reaction.userId?._id || reaction.userId) === String(userDetails?._id));
    const nextEmoji = currentReaction?.emoji === emoji ? null : emoji;
    try {
      setMessageActionError('');
      const response = await setMessageReactionAPI(message._id, nextEmoji, { Authorization: `Bearer ${token}` });
      if (response?.response) throw new Error(response.response.data?.message || 'Could not update reaction.');
      setMessages((previous) => previous.map((item) => item._id === message._id ? response.data : item));
      setActiveMessageMenuId(null);
    } catch (error) {
      setMessageActionError(error.message || 'Could not update reaction.');
    }
  };

  const handleMessagePin = async (message) => {
    try {
      setMessageActionError('');
      const response = await setMessagePinnedAPI(message._id, !message.isPinned, { Authorization: `Bearer ${token}` });
      if (response?.response) throw new Error(response.response.data?.message || 'Could not update message pin.');
      setMessages((previous) => previous.map((item) => item._id === message._id ? { ...item, isPinned: response.data.isPinned } : item));
      setActiveMessageMenuId(null);
    } catch (error) {
      setMessageActionError(error.message || 'Could not update message pin.');
    }
  };

  const handleDeleteMessages = async (messageIds, scope = 'me') => {
    if (!messageIds.length) return;
    try {
      setMessageActionError('');
      await Promise.all(messageIds.map(async (messageId) => {
        const response = await deleteMessageAPI(messageId, scope, { Authorization: `Bearer ${token}` });
        if (response?.response) throw new Error(response.response.data?.message || 'Could not delete message.');
      }));
      if (scope === 'me') {
        setMessages((previous) => previous.filter((message) => !messageIds.includes(message._id)));
      } else {
        setMessages((previous) => previous.map((message) => messageIds.includes(message._id)
          ? { ...message, content: 'Message unsent', image: undefined, audio: undefined, deletedForEveryone: true, reactions: [] }
          : message));
      }
      setSelectedMessageIds([]);
      setSelectionMode(false);
      setActiveMessageMenuId(null);
    } catch (error) {
      setMessageActionError(error.message || 'Could not delete selected messages.');
    }
  };

  const toggleMessageSelection = (messageId) => {
    setSelectedMessageIds((selected) => selected.includes(messageId)
      ? selected.filter((id) => id !== messageId)
      : [...selected, messageId]);
  };

  const openMessageActions = (messageId, clientX, clientY, touch = false) => {
    const useTouchSheet = touch || window.matchMedia('(max-width: 767px)').matches;
    setIsTouchActionMenu(useTouchSheet);
    setMessageMenuPosition({
      x: Math.max(12, Math.min(clientX, window.innerWidth - 276)),
      y: Math.max(12, Math.min(clientY, window.innerHeight - 350))
    });
    setActiveMessageMenuId(messageId);
    setShowAllTimestamps(true);
  };

  const handleMessageContextMenu = (event, messageId) => {
    event.preventDefault();
    if (selectionMode) return;
    openMessageActions(messageId, event.clientX, event.clientY);
  };

  const handleMessagePointerDown = (event, messageId) => {
    if (selectionMode || !['touch', 'pen'].includes(event.pointerType)) return;
    const { clientX, clientY } = event;
    clearTimeout(longPressTimeoutRef.current);
    longPressTimeoutRef.current = setTimeout(() => {
      openMessageActions(messageId, clientX, clientY, true);
    }, 500);
  };

  const clearMessageLongPress = () => clearTimeout(longPressTimeoutRef.current);

  useEffect(() => () => clearTimeout(longPressTimeoutRef.current), []);

  const activeMenuMessage = messages.find((message) => message._id === activeMessageMenuId);

  return (
    <div className={`relative flex h-full min-h-0 min-w-0 flex-col bg-white dark:bg-gray-950 ${selectedChat ? '' : 'hidden md:flex'}`}>
      {selectedChat ? (
        <>
          <header className="flex shrink-0 items-center gap-3 border-b border-gray-200 px-3 py-3 dark:border-gray-800 sm:px-5">
            <button
              type="button"
              onClick={() => setSelectedChat(null)}
              aria-label="Back to conversations"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
            >
              <FiArrowLeft aria-hidden="true" />
            </button>
            <HeaderIdentity to={!isGroupChat && otherUser?._id ? `/user/profile/${otherUser._id}` : null} label={`View ${otherUser?.username || 'user'}'s profile`}>
            <div className="relative h-10 w-10 shrink-0">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                {isGroupChat
                  ? <FiUsers aria-hidden="true" />
                  : <img src={otherUser?.profile || userImg} alt="" className="h-full w-full object-cover" />}
              </div>
              {!isGroupChat && isOtherUserOnline && <span aria-hidden="true" className="absolute -bottom-px -right-px h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-950" />}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                {isGroupChat ? selectedChat.chatName || 'Group chat' : otherUser?.username || 'Conversation'}
              </h2>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                {isGroupChat
                  ? `${participants.length} members`
                  : isOtherUserOnline ? 'Active now' : 'Direct message'}
              </p>
            </div>
            </HeaderIdentity>
            {pinnedMessages.length > 0 && (
              <button
                type="button"
                onClick={() => { setUserInfo(false); setShowPinned((open) => !open); }}
                aria-label={`Pinned messages, ${pinnedMessages.length}`}
                aria-expanded={showPinned}
                title="Pinned messages"
                className={`flex h-9 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold transition hover:bg-gray-100 dark:hover:bg-gray-800 ${showPinned ? 'bg-gray-100 text-[#167b95] dark:bg-gray-800 dark:text-[#8cdef2]' : 'text-gray-500 dark:text-gray-300'}`}
              >
                <FiBookmark aria-hidden="true" />{pinnedMessages.length}
              </button>
            )}
            <button
              type="button"
              onClick={() => { setShowPinned(false); setUserInfo((open) => !open); }}
              aria-label={userinfo ? 'Close conversation details' : 'Conversation details'}
              aria-expanded={userinfo}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              {userinfo ? <FiX aria-hidden="true" /> : <IoIosInformationCircleOutline aria-hidden="true" className="text-xl" />}
            </button>
          </header>

          {(showPinned || userinfo) && (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => { setShowPinned(false); setUserInfo(false); }}
              className="absolute inset-x-0 bottom-0 top-[66px] z-10 cursor-default"
            />
          )}

          {showPinned && (
            <aside aria-label="Pinned messages" className="scrollbar-hide absolute right-0 top-[66px] z-20 max-h-[calc(100%-66px)] w-full max-w-xs overflow-y-auto border-l border-gray-200 bg-white p-4 shadow-xl dark:border-gray-800 dark:bg-gray-900">
              <h3 className="mb-3 text-sm font-semibold">Pinned messages</h3>
              <ul className="space-y-2">
                {pinnedMessages.map((item) => {
                  const senderId = item.senderId?._id || item.senderId;
                  const mine = String(senderId) === String(userDetails?._id);
                  const sender = mine ? 'You' : (participants.find((member) => String(member._id) === String(senderId))?.username || item.senderId?.username || 'Member');
                  const preview = item.content || (item.image ? 'Photo' : item.audio ? 'Voice message' : '');
                  return (
                    <li key={item._id} className="rounded-lg border border-gray-200 dark:border-gray-700">
                      <button type="button" onClick={() => jumpToMessage(item._id)} className="block w-full rounded-t-lg px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
                        <span className="flex items-center justify-between gap-2 text-xs">
                          <b className="truncate text-[#167b95] dark:text-[#8cdef2]">{sender}</b>
                          {item.createdAt && <time dateTime={item.createdAt} className="shrink-0 text-gray-500 dark:text-gray-400">{new Date(item.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</time>}
                        </span>
                        <span className="mt-1 line-clamp-3 block break-words text-sm text-gray-800 dark:text-gray-100">{preview}</span>
                      </button>
                      <button type="button" onClick={() => handleMessagePin(item)} className="w-full rounded-b-lg border-t border-gray-100 px-3 py-1.5 text-left text-xs font-semibold text-gray-500 hover:text-red-600 dark:border-gray-800 dark:text-gray-400 dark:hover:text-red-400">
                        Unpin
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}

          {userinfo && (
            <aside className="scrollbar-hide absolute right-0 top-[66px] z-20 max-h-[calc(100%-66px)] w-full max-w-xs overflow-y-auto border-l border-gray-200 bg-white p-4 shadow-xl dark:border-gray-800 dark:bg-gray-900">
              {isGroupChat && <h3 className="mb-3 text-sm font-semibold">Group members</h3>}
              <div className="space-y-3">
                {isGroupChat && participants.map((member) => (
                  <div key={member._id} className="flex items-center gap-3">
                    <img src={member.profile || userImg} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{member.username || 'Member'}</p>
                      {String(selectedChat.groupAdmin?._id || selectedChat.groupAdmin) === String(member._id) && isGroupChat && (
                        <p className="text-xs text-gray-500">Group admin</p>
                      )}
                    </div>
                    {isGroupAdmin && String(member._id) !== String(userDetails?._id) && (
                      <button
                        type="button"
                        onClick={() => setDialog({ type: 'removeMember', member })}
                        aria-label={`Remove ${member.username || 'member'}`}
                        title="Remove from group"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isGroupAdmin && (
                <div className="mt-5 border-t border-gray-200 pt-4 dark:border-gray-800">
                  <h4 className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">Add people</h4>
                  <input
                    value={memberQuery}
                    onChange={(event) => setMemberQuery(event.target.value)}
                    placeholder="Search people..."
                    aria-label="Search people to add to group"
                    className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm outline-none focus:border-[#66c2dd] dark:border-gray-700 dark:bg-gray-950"
                  />
                  {memberLoading && <p className="py-2 text-xs text-gray-500">Searching...</p>}
                  {memberResults.map((member) => {
                    const checked = selectedMemberIds.includes(member._id);
                    return (
                      <label key={member._id} className="flex cursor-pointer items-center gap-2 py-2 text-sm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setSelectedMemberIds((ids) => checked ? ids.filter((id) => id !== member._id) : [...ids, member._id])}
                          className="accent-[#167b95]"
                        />
                        <img src={member.profile || userImg} alt="" className="h-7 w-7 rounded-full object-cover" />
                        <span className="truncate">{member.username}</span>
                      </label>
                    );
                  })}
                  {memberError && <p role="alert" className="mt-2 text-xs text-red-500">{memberError}</p>}
                  {selectedMemberIds.length > 0 && (
                    <button
                      type="button"
                      onClick={addSelectedMembers}
                      disabled={addingMembers}
                      className="mt-2 w-full rounded-lg bg-[#167b95] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {addingMembers ? 'Adding...' : `Add ${selectedMemberIds.length} ${selectedMemberIds.length === 1 ? 'person' : 'people'}`}
                    </button>
                  )}
                </div>
              )}
              <div className={`space-y-1 ${isGroupChat ? 'mt-5 border-t border-gray-200 pt-4 dark:border-gray-800' : ''}`}>
                <button type="button" onClick={() => setDialog({ type: 'clear' })} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800">
                  <FiTrash2 aria-hidden="true" />Clear chat
                </button>
                {isGroupChat && (
                  <button type="button" onClick={() => setDialog({ type: 'leave' })} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30">
                    <FiLogOut aria-hidden="true" />Leave group
                  </button>
                )}
                {!isGroupChat && otherUser && (
                  <>
                    <button type="button" onClick={() => setDialog({ type: blockedByMe ? 'unblock' : 'block' })} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30">
                      <FiSlash aria-hidden="true" />{blockedByMe ? 'Unblock user' : 'Block user'}
                    </button>
                    <button type="button" onClick={() => setDialog({ type: 'report' })} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30">
                      <FiFlag aria-hidden="true" />Report user
                    </button>
                  </>
                )}
              </div>
            </aside>
          )}

          <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto bg-gray-50 px-3 py-4 dark:bg-gray-950 sm:px-5">
            <div className="flex min-h-full flex-col justify-end gap-3">
            {selectionMode && (
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur dark:border-gray-700 dark:bg-gray-900/95">
                <span className="text-sm font-medium">{selectedMessageIds.length} selected</span>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={!selectedMessageIds.length} onClick={() => handleDeleteMessages(selectedMessageIds, 'me')} className="rounded-md px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40 dark:hover:bg-red-950/40">Delete for me</button>
                  <button type="button" onClick={() => { setSelectionMode(false); setSelectedMessageIds([]); }} className="rounded-md px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">Cancel</button>
                </div>
              </div>
            )}
            {messageActionError && <p role="alert" className="mx-auto max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{messageActionError}</p>}
            {loading && <p className="py-8 text-center text-sm text-gray-500">Loading messages...</p>}
            {!loading && messages.length === 0 && !error && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <FiUsers className="mb-3 text-3xl text-gray-400" aria-hidden="true" />
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Start the conversation</p>
                <p className="mt-1 text-xs text-gray-500">Send a message to get things going.</p>
              </div>
            )}
            {error && <p role="alert" className="mx-auto max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
            {messages.map((msg, index) => {
              const senderId = msg.senderId?._id || msg.senderId;
              const isMine = String(senderId) === String(userDetails?._id);
              const sender = participants.find((user) => String(user._id) === String(senderId));
              const minuteKey = getMinuteKey(msg.createdAt);
              const nextMinuteKey = getMinuteKey(messages[index + 1]?.createdAt);
              const isMinuteGroupEnd = index === messages.length - 1 || minuteKey !== nextMinuteKey;
              const showTimestamp = Boolean(msg.createdAt && isMinuteGroupEnd && (showAllTimestamps || index === messages.length - 1));
              const isSelected = selectedMessageIds.includes(msg._id);
              const reactionEmojis = [...new Set((msg.reactions || []).map((reaction) => reaction.emoji))];
              const replyPreview = msg.replyTo?.deletedForEveryone ? 'Message unsent' : msg.replyTo?.content || (msg.replyTo?.image ? 'Photo' : msg.replyTo?.audio ? 'Voice message' : '');
              return (
                <div
                  key={msg._id}
                  onContextMenu={(event) => handleMessageContextMenu(event, msg._id)}
                  onPointerDown={(event) => handleMessagePointerDown(event, msg._id)}
                  onPointerUp={clearMessageLongPress}
                  onPointerCancel={clearMessageLongPress}
                  onPointerLeave={clearMessageLongPress}
                  onPointerMove={clearMessageLongPress}
                  id={`msg-${msg._id}`}
                  className={`relative flex w-full min-w-0 select-none flex-col rounded-xl transition-shadow duration-500 ${isMine ? 'items-end' : 'items-start'} ${highlightId === msg._id ? 'ring-2 ring-[#66c2dd] ring-offset-4 ring-offset-transparent' : ''}`}
                >
                  <div className={`flex w-full max-w-full items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                    {selectionMode && (
                      <button type="button" role="checkbox" aria-checked={isSelected} aria-label={`Select message ${index + 1}`} onClick={() => toggleMessageSelection(msg._id)} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${isSelected ? 'border-[#167b95] bg-[#167b95] text-white' : 'border-gray-400 bg-white dark:border-gray-600 dark:bg-gray-900'}`}>
                        {isSelected ? '✓' : ''}
                      </button>
                    )}
                    <div className="flex min-w-0 max-w-[85%] flex-col sm:max-w-[70%]">
                      {msg.isPinned && <span className={`mb-1 flex items-center gap-1 text-[10px] text-gray-500 ${isMine ? 'justify-end' : ''}`}><FiBookmark aria-hidden="true" />Pinned</span>}
                      {msg.replyTo && (
                        <div className={`mb-1 max-w-[85%] rounded-lg border-l-2 border-[#66c2dd] bg-gray-100 px-2 py-1 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-300 ${isMine ? 'self-end' : 'self-start'}`}>
                          <span className="font-semibold">{msg.replyTo.senderId?.username || 'Reply'}</span>
                          <p className="max-w-full truncate">{replyPreview}</p>
                        </div>
                      )}
                      {isGroupChat && !isMine && <p className="mb-1 px-1 text-xs font-semibold text-[#167b95] dark:text-[#8cdef2]">{sender?.username || 'Member'}</p>}
                      {msg.deletedForEveryone ? (
                        <p className="rounded-2xl bg-gray-100 px-3.5 py-2.5 text-sm italic text-gray-500 dark:bg-gray-800">Message unsent</p>
                      ) : (
                        <>
                          {msg.content && (
                            <button
                              type="button"
                              onClick={() => selectionMode ? toggleMessageSelection(msg._id) : setShowAllTimestamps(true)}
                              aria-label={selectionMode ? `Select message ${index + 1}` : 'Show message time'}
                              className={`w-fit max-w-full break-words rounded-2xl px-3.5 py-2.5 text-left ${isMine ? 'rounded-br-md bg-[#167b95] text-white' : 'rounded-bl-md bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-gray-100'} ${isSelected ? 'ring-2 ring-[#66c2dd]' : ''}`}
                            >
                              <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                            </button>
                          )}
                          {msg.edited && <span className={`mt-0.5 px-1 text-[10px] text-gray-500 dark:text-gray-400 ${isMine ? 'self-end' : 'self-start'}`}>edited</span>}
                          {msg.image && (
                            <button
                              type="button"
                              aria-label="Image message"
                              onClick={() => selectionMode && toggleMessageSelection(msg._id)}
                              className={`block w-fit max-w-full overflow-hidden rounded-xl ${isMine ? 'self-end' : 'self-start'} ${isSelected ? 'ring-2 ring-[#66c2dd]' : ''}`}
                            >
                              <img src={msg.image} alt="Image attachment" className="block max-h-80 w-auto max-w-full rounded-xl object-contain" />
                            </button>
                          )}
                          {msg.audio && <div className={`w-fit max-w-full rounded-2xl px-3 py-2 ${isMine ? 'bg-[#167b95]' : 'bg-white shadow-sm dark:bg-gray-800'}`}><audio controls preload="metadata" src={msg.audio} className="max-w-full" aria-label="Voice message" /></div>}
                        </>
                      )}
                      {msg.reactions?.length > 0 && (
                        <div className={`mt-1 flex flex-wrap gap-1 ${isMine ? 'justify-end' : ''}`}>
                          {reactionEmojis.map((emoji) => {
                            const reactions = msg.reactions.filter((reaction) => reaction.emoji === emoji);
                            const reactedByMe = reactions.some((reaction) => String(reaction.userId?._id || reaction.userId) === String(userDetails?._id));
                            return <button key={emoji} type="button" onClick={() => handleMessageReaction(msg, emoji)} className={`rounded-full border px-2 py-0.5 text-xs ${reactedByMe ? 'border-[#167b95] bg-[#66c2dd]/20' : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900'}`}>{emoji} {reactions.length}</button>;
                          })}
                        </div>
                      )}
                      {showTimestamp && <time dateTime={msg.createdAt} className={`mt-1 px-1 text-[10px] text-gray-500 dark:text-gray-400 ${isMine ? 'text-right' : 'text-left'}`}>{new Date(msg.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>}
                    </div>
                  </div>
                </div>
              );
            })}
            {typingUserId && <p className="text-xs italic text-gray-500">{typingUser?.username || 'Someone'} is typing...</p>}
            <div ref={scrollRef} />
            </div>
          </div>

          {activeMenuMessage && createPortal((
            <>
              <button
                type="button"
                onClick={() => setActiveMessageMenuId(null)}
                aria-label="Close message actions"
                className={`fixed inset-0 z-40 ${isTouchActionMenu ? 'bg-black/35 backdrop-blur-[2px]' : 'bg-transparent'}`}
              />
              <div
                role="dialog"
                aria-label="Message actions"
                style={isTouchActionMenu ? undefined : { left: messageMenuPosition.x, top: messageMenuPosition.y }}
                className={`fixed z-50 w-64 rounded-xl border border-gray-200 bg-white p-2 text-gray-900 shadow-2xl dark:border-gray-700 dark:bg-gray-900 dark:text-white ${isTouchActionMenu ? 'bottom-[128px] left-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2' : ''}`}
              >
                <p className="px-2 pb-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {activeMenuMessage.createdAt && new Date(activeMenuMessage.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                </p>
                <p className="px-2 pb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">Tap and hold to react</p>
                <div className="mb-2 flex justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
                  {['❤️', '😂', '😮', '😢', '👍', '🙏'].map((emoji) => {
                    const ownReaction = (activeMenuMessage.reactions || []).find((reaction) => String(reaction.userId?._id || reaction.userId) === String(userDetails?._id));
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleMessageReaction(activeMenuMessage, emoji)}
                        aria-label={`React ${emoji}`}
                        className={`rounded-md p-1.5 text-lg hover:bg-gray-100 dark:hover:bg-gray-800 ${ownReaction?.emoji === emoji ? 'bg-[#66c2dd]/20 ring-1 ring-[#167b95]' : ''}`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
                <button type="button" onClick={() => { setReplyToMessage(activeMenuMessage); setActiveMessageMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800"><FiCornerUpLeft aria-hidden="true" />Reply</button>
                <button type="button" onClick={() => handleMessagePin(activeMenuMessage)} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800"><FiBookmark aria-hidden="true" />{activeMenuMessage.isPinned ? 'Unpin message' : 'Pin message'}</button>
                <button type="button" onClick={() => { setSelectionMode(true); setSelectedMessageIds([activeMenuMessage._id]); setActiveMessageMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800">Select messages</button>
                {String(activeMenuMessage.senderId?._id || activeMenuMessage.senderId) === String(userDetails?._id) && canEditOwnMessage(activeMenuMessage) && (
                  <button type="button" onClick={() => startEdit(activeMenuMessage)} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800">
                    <FiEdit2 aria-hidden="true" />Edit
                  </button>
                )}
                {String(activeMenuMessage.senderId?._id || activeMenuMessage.senderId) !== String(userDetails?._id) && !activeMenuMessage.deletedForEveryone && (
                  <button type="button" onClick={() => { setDialog({ type: 'report', message: activeMenuMessage }); setActiveMessageMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800">
                    <FiFlag aria-hidden="true" />Report message
                  </button>
                )}
                <button type="button" onClick={() => handleDeleteMessages([activeMenuMessage._id], 'me')} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><FiTrash2 aria-hidden="true" />Delete for you</button>
                {String(activeMenuMessage.senderId?._id || activeMenuMessage.senderId) === String(userDetails?._id) && !activeMenuMessage.deletedForEveryone && (
                  <button type="button" onClick={() => handleDeleteMessages([activeMenuMessage._id], 'everyone')} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><FiTrash2 aria-hidden="true" />Unsend</button>
                )}
              </div>
            </>
          ), document.body)}

          {chatLocked ? (
            <div className="shrink-0 border-t border-gray-200 bg-white px-4 py-5 text-center dark:border-gray-800 dark:bg-gray-950" role="status">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {blockedByMe ? `You blocked ${otherUser?.username || 'this user'}` : "You can't reply to this conversation"}
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-gray-500 dark:text-gray-400">
                {blockedByMe ? "You can't message each other in this chat. Unblock to start messaging again." : "You can't send messages in this chat right now."}
              </p>
              {blockedByMe && (
                <button type="button" onClick={() => setDialog({ type: 'unblock' })} className="mt-3 rounded-md px-3 py-1.5 text-sm font-semibold text-sky-600 hover:bg-sky-50 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-500 dark:text-sky-400 dark:hover:bg-sky-950/40 dark:hover:text-sky-300">
                  Unblock
                </button>
              )}
            </div>
          ) : (
          <form onSubmit={handleSendMessage} className="shrink-0 border-t border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950 sm:px-5">
            {editingMessage && (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border-l-2 border-amber-500 bg-gray-50 px-3 py-2 dark:bg-gray-900">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Editing message</p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">{editingMessage.content}</p>
                </div>
                <button type="button" onClick={cancelEdit} aria-label="Cancel edit" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-800"><FiX aria-hidden="true" /></button>
              </div>
            )}
            {replyToMessage && (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border-l-2 border-[#167b95] bg-gray-50 px-3 py-2 dark:bg-gray-900">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#167b95]">Replying to {replyToMessage.senderId?.username || 'message'}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">{replyToMessage.deletedForEveryone ? 'Message unsent' : replyToMessage.content || (replyToMessage.image ? 'Photo' : 'Voice message')}</p>
                </div>
                <button type="button" onClick={() => setReplyToMessage(null)} aria-label="Cancel reply" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-800"><FiX aria-hidden="true" /></button>
              </div>
            )}
            {selectedImage && imagePreview && (
              <div className="relative mb-3 inline-block">
                <img src={imagePreview} alt="Image attachment preview" className="h-20 max-w-32 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => { setSelectedImage(null); if (imageInputRef.current) imageInputRef.current.value = ''; }}
                  aria-label="Remove selected image"
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-white shadow"
                >
                  <FiX aria-hidden="true" />
                </button>
              </div>
            )}
            {isRecording && <p className="mb-2 text-xs font-medium text-red-600" aria-live="polite">Recording {Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, '0')} · tap stop to send</p>}
            {error && <p role="alert" className="mb-2 text-xs text-red-500">{error}</p>}
            <div className="flex items-end gap-2">
              <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={sending || isRecording || Boolean(editingMessage)}
                aria-label="Attach image"
                title="Attach image"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-[#167b95] disabled:opacity-50 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <FiImage aria-hidden="true" className="text-lg" />
              </button>
              <button
                type="button"
                onClick={handleToggleRecording}
                disabled={sending || Boolean(selectedImage) || Boolean(editingMessage)}
                aria-label={isRecording ? 'Stop and send voice note' : 'Record voice note'}
                title={isRecording ? 'Stop and send voice note' : 'Record voice note'}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition disabled:opacity-50 ${isRecording ? 'bg-red-100 text-red-600 dark:bg-red-950/50' : 'text-gray-500 hover:bg-gray-100 hover:text-[#167b95] dark:text-gray-300 dark:hover:bg-gray-800'}`}
              >
                {isRecording ? <FiSquare aria-hidden="true" /> : <FiMic aria-hidden="true" className="text-lg" />}
              </button>
              <textarea
                rows={1}
                value={message}
                maxLength={editingMessage ? 4000 : 5000}
                disabled={isRecording}
                onChange={handleTyping}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) handleSendMessage(event);
                }}
                placeholder={isRecording ? 'Recording voice note...' : 'Write a message...'}
                aria-label="Write a message"
                className="max-h-32 min-w-0 flex-1 resize-y rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-[#66c2dd] focus:ring-2 focus:ring-[#66c2dd]/20 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={(!message.trim() && !selectedImage) || sending || isRecording}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#167b95] text-white transition hover:bg-[#12677d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <IoSend aria-hidden="true" />
              </button>
            </div>
          </form>
          )}

          {dialog?.type === 'removeMember' && (
            <ConfirmDialog
              title={`Remove ${dialog.member?.username || 'member'}?`}
              body="They will no longer receive messages from this group. They can be added again later."
              confirmLabel="Remove"
              danger
              busy={dialogBusy}
              onConfirm={confirmRemoveMember}
              onCancel={closeDialog}
            />
          )}
          {dialog?.type === 'leave' && (
            <ConfirmDialog
              title="Leave this group?"
              body={isGroupAdmin
                ? 'You will stop receiving messages from this group. Another member will become the admin.'
                : 'You will stop receiving messages from this group.'}
              confirmLabel="Leave group"
              danger
              busy={dialogBusy}
              onConfirm={confirmLeaveGroup}
              onCancel={closeDialog}
            />
          )}
          {dialog?.type === 'clear' && (
            <ConfirmDialog title="Clear this chat?" body="This removes the existing messages for you only. Other people in the chat keep theirs." confirmLabel="Clear chat" danger busy={dialogBusy} onConfirm={confirmClear} onCancel={closeDialog} />
          )}
          {(dialog?.type === 'block' || dialog?.type === 'unblock') && (
            <ConfirmDialog
              title={dialog.type === 'block' ? `Block ${otherUser?.username || 'this user'}?` : `Unblock ${otherUser?.username || 'this user'}?`}
              body={dialog.type === 'block'
                ? "You won't be able to message each other, and any connection between you will be removed."
                : 'You will be able to message each other again, unless they have blocked you too.'}
              confirmLabel={dialog.type === 'block' ? 'Block' : 'Unblock'}
              danger={dialog.type === 'block'}
              busy={dialogBusy}
              onConfirm={confirmBlockToggle}
              onCancel={closeDialog}
            />
          )}
          {dialog?.type === 'report' && (
            <ReportDialog title={dialog.message ? 'Report this message' : `Report ${otherUser?.username || 'user'}`} busy={dialogBusy} error={dialogError} onSubmit={submitReport} onCancel={closeDialog} />
          )}
        </>
      ) : (
        <div className="flex h-full flex-col items-center justify-center px-6 text-center text-gray-500">
          <FiUsers className="mb-4 text-4xl text-gray-400" aria-hidden="true" />
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">Your messages</h2>
          <p className="mt-1 text-sm">Choose a conversation to start chatting.</p>
        </div>
      )}
    </div>
  );
}

export default Rightside;
