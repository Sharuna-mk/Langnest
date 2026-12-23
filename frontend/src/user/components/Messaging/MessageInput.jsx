import { useState, useRef, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectReplyingTo,
  selectEditingMessage,
  setReplyingTo,
  setEditingMessage,
  addMessage,
  updateMessage,
} from '../../../store/slices/messageSlice';
import { useSendMessageMutation, useEditMessageMutation } from '../../../store/api/messageApi';
import { useSocket } from '../../../context/socketHooks';

// --- Icons ---
const PaperclipIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.586-6.586a4 4 0 00-5.656-5.656L5.757 10.757a6 6 0 008.486 8.486l6.586-6.586" />
  </svg>
);

const ImageIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const EmojiIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const MicIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
  </svg>
);

const SendIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const FileIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

// --- Emoji Picker ---
const EMOJI_LIST = [
  '😀','😂','😍','🥰','😎','🤔','😢','😡','👍','👎',
  '❤️','🔥','🎉','✅','🚀','💯','😊','🙏','👀','💪',
  '😴','🤣','😅','😬','🤯','🤗','😏','🥳','😤','🫡',
];

const EmojiPicker = ({ onSelect }) => (
  <div className="absolute bottom-full left-0 mb-2 bg-gray-800 border border-gray-700 rounded-xl shadow-xl p-3 grid grid-cols-10 gap-1 z-50 w-72">
    {EMOJI_LIST.map((emoji) => (
      <button
        key={emoji}
        type="button"
        onClick={() => onSelect(emoji)}
        className="text-lg hover:bg-gray-700 rounded p-0.5 transition-colors"
      >
        {emoji}
      </button>
    ))}
  </div>
);

// --- File Preview Item ---
const FilePreviewItem = ({ file, progress, onRemove }) => {
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (isImage || isVideo) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file, isImage, isVideo]);

  return (
    <div className="relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border border-gray-700 bg-gray-800 group">
      {isImage && previewUrl && (
        <img src={previewUrl} alt={file.name} className="w-full h-full object-cover" />
      )}
      {isVideo && previewUrl && (
        <video src={previewUrl} className="w-full h-full object-cover" muted />
      )}
      {!isImage && !isVideo && (
        <div className="w-full h-full flex flex-col items-center justify-center p-1 gap-1">
          <FileIcon />
          <span className="text-xs text-gray-300 text-center truncate w-full px-1">{file.name}</span>
        </div>
      )}
      {typeof progress === 'number' && progress < 100 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-700">
          <div
            className="h-1 bg-violet-500 transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/70 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
      >
        <XIcon />
      </button>
    </div>
  );
};

// --- Simulate upload progress helper ---
const simulateUploadProgress = (fileId, setFileProgresses) => {
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 20 + 5;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);
    }
    setFileProgresses((prev) => ({ ...prev, [fileId]: Math.min(Math.round(progress), 100) }));
  }, 150);
  return interval;
};

// --- Format seconds as MM:SS ---
const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

// --- Main Component ---
export default function MessageInput({ conversationId }) {
  const dispatch = useDispatch();
  const socket = useSocket();
  const replyingTo = useSelector(selectReplyingTo);
  const editingMessage = useSelector(selectEditingMessage);

  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [fileProgresses, setFileProgresses] = useState({});
  const [isDragging, setIsDragging] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const typingTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const progressIntervalsRef = useRef({});

  const [sendMessage] = useSendMessageMutation();
  const [editMessage] = useEditMessageMutation();

  // Pre-fill textarea when editing
  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.content || '');
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    const lineHeight = 24;
    const maxHeight = lineHeight * 6;
    textarea.style.height = Math.min(textarea.scrollHeight, maxHeight) + 'px';
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [text]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimeout(typingTimerRef.current);
      clearInterval(recordTimerRef.current);
      Object.values(progressIntervalsRef.current).forEach(clearInterval);
    };
  }, []);

  // Typing events
  const handleTyping = useCallback(() => {
    if (!socket || !conversationId) return;
    socket.emit('typing:start', { conversationId });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId });
    }, 3000);
  }, [socket, conversationId]);

  const handleTextChange = (e) => {
    setText(e.target.value);
    handleTyping();
  };

  // Add files helper
  const addFiles = useCallback((newFiles) => {
    const fileArray = Array.from(newFiles);
    setFiles((prev) => {
      const updated = [...prev, ...fileArray];
      fileArray.forEach((file) => {
        const fileId = `${file.name}-${file.size}-${file.lastModified}`;
        const interval = simulateUploadProgress(fileId, setFileProgresses);
        progressIntervalsRef.current[fileId] = interval;
      });
      return updated;
    });
  }, []);

  const removeFile = (index) => {
    setFiles((prev) => {
      const file = prev[index];
      const fileId = `${file.name}-${file.size}-${file.lastModified}`;
      clearInterval(progressIntervalsRef.current[fileId]);
      delete progressIntervalsRef.current[fileId];
      setFileProgresses((p) => {
        const copy = { ...p };
        delete copy[fileId];
        return copy;
      });
      return prev.filter((_, i) => i !== index);
    });
  };

  // Drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  // Emoji
  const handleEmojiSelect = (emoji) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newText = text.slice(0, start) + emoji + text.slice(end);
    setText(newText);
    setShowEmoji(false);
    setTimeout(() => {
      textarea.selectionStart = start + emoji.length;
      textarea.selectionEnd = start + emoji.length;
      textarea.focus();
    }, 0);
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      // mic not available
    }
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    mediaRecorderRef.current.stream?.getTracks().forEach((t) => t.stop());
    setIsRecording(false);
    clearInterval(recordTimerRef.current);
    setRecordSeconds(0);
  };

  const cancelRecording = () => {
    stopRecording();
    audioChunksRef.current = [];
  };

  const sendVoiceNote = () => {
    if (!mediaRecorderRef.current) return;
    mediaRecorderRef.current.onstop = () => {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      const voiceFile = new File([blob], `voice-note-${Date.now()}.webm`, { type: 'audio/webm' });
      handleSend([], voiceFile);
      audioChunksRef.current = [];
    };
    stopRecording();
  };

  // Send / Edit
  const handleSend = useCallback(
    async (overrideFiles = [], voiceFile = null) => {
      const trimmed = text.trim();
      const filesToSend = voiceFile ? [voiceFile] : (overrideFiles.length > 0 ? overrideFiles : files);

      if (!trimmed && filesToSend.length === 0) return;

      // Stop typing
      if (socket && conversationId) {
        socket.emit('typing:stop', { conversationId });
      }
      clearTimeout(typingTimerRef.current);

      if (editingMessage) {
        const msgId = editingMessage._id || editingMessage.id;
        try {
          await editMessage({ messageId: msgId, content: trimmed }).unwrap();
          dispatch(
            updateMessage({
              conversationId,
              messageId: msgId,
              changes: { content: trimmed, edited: true },
            })
          );
        } catch {
          // handle error silently
        }
        dispatch(setEditingMessage(null));
        setText('');
        return;
      }

      // Build optimistic message
      const tempId = `temp-${Date.now()}`;
      const optimistic = {
        _id: tempId,
        conversationId,
        content: trimmed,
        contentType: voiceFile ? 'audio' : filesToSend.length > 0 ? 'mixed' : 'text',
        replyTo: replyingTo ? replyingTo._id || replyingTo.id : null,
        createdAt: new Date().toISOString(),
        isPending: true,
      };
      dispatch(addMessage({ conversationId, message: optimistic }));

      setText('');
      setFiles([]);
      setFileProgresses({});
      dispatch(setReplyingTo(null));

      try {
        await sendMessage({
          conversationId,
          content: trimmed,
          contentType: optimistic.contentType,
          replyTo: optimistic.replyTo,
          attachments: filesToSend.map((f) => f.name),
        }).unwrap();
      } catch {
        // handle error silently
      }
    },
    [
      text,
      files,
      conversationId,
      socket,
      replyingTo,
      editingMessage,
      dispatch,
      sendMessage,
      editMessage,
    ]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const canSend = text.trim().length > 0 || files.length > 0;

  return (
    <div
      className={`relative flex flex-col bg-gray-900 border-t transition-colors duration-200 ${
        isDragging ? 'border-violet-500 bg-violet-900/20' : 'border-gray-700'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-violet-900/30 border-2 border-dashed border-violet-500 rounded-lg pointer-events-none">
          <p className="text-violet-300 font-semibold text-lg">Drop files here</p>
        </div>
      )}

      {/* Edit mode banner */}
      {editingMessage && (
        <div className="flex items-center justify-between px-4 py-2 bg-yellow-900/40 border-b border-yellow-700/50">
          <div className="flex items-center gap-2">
            <span className="w-1 h-5 bg-yellow-400 rounded-full" />
            <span className="text-yellow-300 text-sm font-medium">Editing message</span>
          </div>
          <button
            type="button"
            onClick={() => {
              dispatch(setEditingMessage(null));
              setText('');
            }}
            className="text-yellow-400 hover:text-yellow-200 transition-colors"
          >
            <XIcon />
          </button>
        </div>
      )}

      {/* Reply banner */}
      {replyingTo && !editingMessage && (
        <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
          <div className="flex items-center gap-2">
            <span className="w-1 h-5 bg-violet-500 rounded-full" />
            <div>
              <p className="text-violet-400 text-xs font-semibold">
                Replying to {replyingTo.sender?.username || 'message'}
              </p>
              <p className="text-gray-400 text-xs truncate max-w-xs">
                {replyingTo.content || ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => dispatch(setReplyingTo(null))}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <XIcon />
          </button>
        </div>
      )}

      {/* File previews */}
      {files.length > 0 && (
        <div className="flex gap-2 px-4 pt-3 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-gray-700">
          {files.map((file, idx) => {
            const fileId = `${file.name}-${file.size}-${file.lastModified}`;
            return (
              <FilePreviewItem
                key={fileId}
                file={file}
                progress={fileProgresses[fileId]}
                onRemove={() => removeFile(idx)}
              />
            );
          })}
        </div>
      )}

      {/* Recording UI */}
      {isRecording ? (
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span className="text-red-400 text-sm font-mono font-semibold">
              {formatTime(recordSeconds)}
            </span>
          </span>
          <span className="text-gray-400 text-sm flex-1">Recording voice note...</span>
          <button
            type="button"
            onClick={cancelRecording}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm transition-colors"
          >
            <XIcon />
            Cancel
          </button>
          <button
            type="button"
            onClick={sendVoiceNote}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
          >
            <SendIcon />
            Send
          </button>
        </div>
      ) : (
        /* Normal input row */
        <div className="flex items-end gap-2 px-3 py-3">
          {/* Left actions */}
          <div className="flex items-center gap-0.5 flex-shrink-0 pb-1">
            {/* Attachment */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach file"
              className="p-2 text-gray-400 hover:text-violet-400 hover:bg-gray-800 rounded-lg transition-colors"
            >
              <PaperclipIcon />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files.length > 0) addFiles(e.target.files);
                e.target.value = '';
              }}
            />

            {/* Image */}
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Attach image"
              className="p-2 text-gray-400 hover:text-violet-400 hover:bg-gray-800 rounded-lg transition-colors"
            >
              <ImageIcon />
            </button>
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files.length > 0) addFiles(e.target.files);
                e.target.value = '';
              }}
            />

            {/* Emoji */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEmoji((v) => !v)}
                title="Emoji"
                className="p-2 text-gray-400 hover:text-violet-400 hover:bg-gray-800 rounded-lg transition-colors"
              >
                <EmojiIcon />
              </button>
              {showEmoji && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowEmoji(false)}
                  />
                  <div className="relative z-50">
                    <EmojiPicker onSelect={handleEmojiSelect} />
                  </div>
                </>
              )}
            </div>

            {/* Voice */}
            <button
              type="button"
              onMouseDown={startRecording}
              onMouseUp={sendVoiceNote}
              onTouchStart={startRecording}
              onTouchEnd={sendVoiceNote}
              title="Hold to record voice note"
              className="p-2 text-gray-400 hover:text-violet-400 hover:bg-gray-800 rounded-lg transition-colors select-none"
            >
              <MicIcon />
            </button>
          </div>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder={editingMessage ? 'Edit your message...' : 'Type a message...'}
            rows={1}
            className="flex-1 bg-gray-800 text-gray-100 placeholder-gray-500 rounded-xl px-4 py-2.5 text-sm resize-none outline-none border border-gray-700 focus:border-violet-500 transition-colors leading-6 min-h-[42px]"
            style={{ overflowY: 'hidden' }}
          />

          {/* Send button */}
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!canSend}
            title={editingMessage ? 'Save edit' : 'Send message'}
            className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 mb-0.5 ${
              canSend
                ? 'bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-900/40 scale-100'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed scale-95'
            }`}
          >
            <SendIcon />
          </button>
        </div>
      )}
    </div>
  );
}
