// === FILE 3 === GroupChatModal.jsx
// Modal to create a new group chat — 2-step wizard: select participants, then group details

import { useState, useRef, useEffect, useCallback } from "react";
import { useDispatch } from "react-redux";
import { useSearchUsersQuery } from "../../../store/api/userApi";
import { useCreateGroupChatMutation } from "../../../store/api/chatApi";
import { setSelectedConversation } from "../../../store/slices/chatSlice";

// ── UserChip — selected participant tag ──────────────────────────────────────

function UserChip({ user, onRemove }) {
  const avatar = user.avatar || user.profilePic || user.profileImage;
  const name = user.name || user.username || "User";

  return (
    <span className="inline-flex items-center gap-1.5 bg-indigo-600/30 border border-indigo-500/50 text-indigo-200 text-xs font-medium rounded-full px-2.5 py-1 max-w-[160px]">
      {avatar ? (
        <img src={avatar} alt={name} className="w-4 h-4 rounded-full object-cover flex-shrink-0" />
      ) : (
        <span className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] text-white flex-shrink-0">
          {name[0].toUpperCase()}
        </span>
      )}
      <span className="truncate">{name}</span>
      <button
        onClick={() => onRemove(user)}
        className="flex-shrink-0 w-3.5 h-3.5 flex items-center justify-center rounded-full hover:bg-indigo-500/50 text-indigo-300 hover:text-white transition"
        aria-label={`Remove ${name}`}
      >
        <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </span>
  );
}

// ── UserSearchResult — single result row ─────────────────────────────────────

function UserSearchResult({ user, selected, onToggle }) {
  const avatar = user.avatar || user.profilePic || user.profileImage;
  const name = user.name || user.username || "User";
  const username = user.username ? `@${user.username}` : "";

  return (
    <button
      onClick={() => onToggle(user)}
      className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-700/60 transition text-left ${
        selected ? "bg-indigo-900/30" : ""
      }`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        {avatar ? (
          <img src={avatar} alt={name} className="w-9 h-9 rounded-full object-cover" />
        ) : (
          <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold text-sm">
            {name[0].toUpperCase()}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-100 truncate">{name}</p>
        {username && <p className="text-xs text-gray-400 truncate">{username}</p>}
      </div>

      {/* Checkbox */}
      <div
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${
          selected ? "bg-indigo-600 border-indigo-600" : "border-gray-500"
        }`}
      >
        {selected && (
          <svg className="w-3 h-3 text-white fill-none stroke-current" strokeWidth={3} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
    </button>
  );
}

// ── Step 1 — Participant selection ───────────────────────────────────────────

function StepSelectParticipants({ selected, onToggle, onRemove }) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const debounceRef = useRef(null);

  const handleQueryChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQuery(val.trim()), 300);
  };

  useEffect(() => () => clearTimeout(debounceRef.current), []);

  const { data: searchData, isFetching } = useSearchUsersQuery(
    { q: debouncedQuery, limit: 20 },
    { skip: debouncedQuery.length < 1 }
  );

  const results = searchData?.users || searchData?.results || searchData || [];
  const userList = Array.isArray(results) ? results : [];

  const selectedIds = new Set(selected.map((u) => u._id || u.id));

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pt-3 pb-2 border-b border-gray-700">
          {selected.map((u) => (
            <UserChip key={u._id || u.id} user={u} onRemove={onRemove} />
          ))}
        </div>
      )}

      {/* Search input */}
      <div className="px-4 py-3 border-b border-gray-700">
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search users..."
            autoFocus
            className="w-full bg-gray-700 text-gray-100 placeholder-gray-400 rounded-lg pl-9 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition"
          />
          {isFetching && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          )}
        </div>
      </div>

      {/* Results list */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700">
        {debouncedQuery.length > 0 && !isFetching && userList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-500">
            <p className="text-sm">No users found</p>
          </div>
        ) : debouncedQuery.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-500">
            <svg className="w-10 h-10 mb-2 opacity-40" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            <p className="text-sm">Search for people to add</p>
          </div>
        ) : (
          userList.map((user) => (
            <UserSearchResult
              key={user._id || user.id}
              user={user}
              selected={selectedIds.has(user._id || user.id)}
              onToggle={onToggle}
            />
          ))
        )}
      </div>

      {/* Min participants hint */}
      {selected.length > 0 && selected.length < 2 && (
        <p className="px-4 py-2 text-xs text-amber-400 border-t border-gray-700">
          Add at least {2 - selected.length} more participant{2 - selected.length > 1 ? "s" : ""} to create a group
        </p>
      )}
    </div>
  );
}

// ── Step 2 — Group details ────────────────────────────────────────────────────

function StepGroupDetails({ groupName, setGroupName, description, setDescription, avatar, setAvatar, avatarPreview, setAvatarPreview }) {
  const fileRef = useRef(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatar(file);
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const removeAvatar = () => {
    setAvatar(null);
    setAvatarPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="flex flex-col gap-5 px-4 py-5 flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700">
      {/* Avatar upload */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          {avatarPreview ? (
            <div className="relative">
              <img
                src={avatarPreview}
                alt="Group avatar preview"
                className="w-20 h-20 rounded-full object-cover ring-2 ring-indigo-500"
              />
              <button
                onClick={removeAvatar}
                className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center rounded-full bg-red-500 hover:bg-red-600 text-white transition"
                aria-label="Remove avatar"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="w-20 h-20 rounded-full bg-gray-700 hover:bg-gray-600 border-2 border-dashed border-gray-500 hover:border-indigo-500 flex flex-col items-center justify-center text-gray-400 hover:text-indigo-400 transition"
              aria-label="Upload group avatar"
            >
              <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              <span className="text-xs">Photo</span>
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          className="hidden"
        />
        <p className="text-xs text-gray-500">Optional group photo</p>
      </div>

      {/* Group name */}
      <div>
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
          Group Name <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          placeholder="e.g. React Study Group"
          maxLength={80}
          className="w-full bg-gray-700 text-gray-100 placeholder-gray-400 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition"
        />
        <p className="mt-1 text-right text-xs text-gray-600">{groupName.length}/80</p>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What's this group about?"
          rows={3}
          maxLength={300}
          className="w-full bg-gray-700 text-gray-100 placeholder-gray-400 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none"
        />
        <p className="mt-1 text-right text-xs text-gray-600">{description.length}/300</p>
      </div>
    </div>
  );
}

// ── Main modal component ──────────────────────────────────────────────────────

/**
 * GroupChatModal
 * Props:
 *   onClose {function} — called when modal should close
 */
export default function GroupChatModal({ onClose }) {
  const dispatch = useDispatch();

  // Step: 1 = select participants, 2 = group details
  const [step, setStep] = useState(1);

  // Step 1 state
  const [selectedUsers, setSelectedUsers] = useState([]);

  // Step 2 state
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  const [createGroupChat, { isLoading, error: createError }] = useCreateGroupChatMutation();

  // ── participant toggle ──────────────────────────────────────────────────

  const toggleUser = useCallback((user) => {
    setSelectedUsers((prev) => {
      const id = user._id || user.id;
      const exists = prev.some((u) => (u._id || u.id) === id);
      return exists ? prev.filter((u) => (u._id || u.id) !== id) : [...prev, user];
    });
  }, []);

  const removeUser = useCallback((user) => {
    const id = user._id || user.id;
    setSelectedUsers((prev) => prev.filter((u) => (u._id || u.id) !== id));
  }, []);

  // ── navigation ──────────────────────────────────────────────────────────

  const canProceedStep1 = selectedUsers.length >= 2;
  const canCreate = groupName.trim().length > 0;

  const handleNext = () => {
    if (step === 1 && canProceedStep1) setStep(2);
  };

  const handleBack = () => {
    if (step === 2) setStep(1);
    else onClose();
  };

  // ── create group ────────────────────────────────────────────────────────

  const handleCreate = async () => {
    if (!canCreate || isLoading) return;

    try {
      let avatarUrl = null;

      // If an avatar file was picked, upload it first via FormData
      if (avatar) {
        const formData = new FormData();
        formData.append("file", avatar);
        // We attempt the upload via a direct fetch so we don't couple another
        // RTK mutation here. If it fails we proceed without avatar.
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            body: formData,
            credentials: "include",
          });
          const json = await res.json();
          avatarUrl = json.url || json.imageUrl || null;
        } catch {
          // non-fatal — proceed without avatar
        }
      }

      const participantIds = selectedUsers.map((u) => u._id || u.id);

      const result = await createGroupChat({
        name: groupName.trim(),
        participants: participantIds,
        avatar: avatarUrl,
        description: description.trim() || undefined,
      }).unwrap();

      // Set the newly created conversation as selected
      const conversation = result.chat || result.conversation || result;
      dispatch(setSelectedConversation(conversation));

      onClose();
    } catch {
      // Error is surfaced via createError from the mutation
    }
  };

  // ── close on backdrop click ─────────────────────────────────────────────

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  // ── keyboard close ──────────────────────────────────────────────────────

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // ── render ──────────────────────────────────────────────────────────────

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={handleBackdropClick}
    >
      <div
        className="relative flex flex-col w-full max-w-md bg-gray-900 rounded-2xl shadow-2xl border border-gray-700 overflow-hidden"
        style={{ maxHeight: "90vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-700 shrink-0">
          <button
            onClick={handleBack}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-700 text-gray-400 hover:text-white transition"
            aria-label={step === 1 ? "Close" : "Back"}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex-1">
            <h2 className="text-white font-semibold text-base">
              {step === 1 ? "New Group" : "Group Details"}
            </h2>
            <p className="text-xs text-gray-400">
              {step === 1
                ? `Step 1 of 2 — Select participants`
                : `Step 2 of 2 — ${selectedUsers.length} participant${selectedUsers.length !== 1 ? "s" : ""}`}
            </p>
          </div>

          {/* Step indicator */}
          <div className="flex gap-1.5">
            {[1, 2].map((s) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  s === step ? "w-6 bg-indigo-500" : "w-1.5 bg-gray-600"
                }`}
              />
            ))}
          </div>
        </div>

        {/* ── Body ───────────────────────────────────────────────────────── */}
        <div className="flex flex-col flex-1 min-h-0">
          {step === 1 ? (
            <StepSelectParticipants
              selected={selectedUsers}
              onToggle={toggleUser}
              onRemove={removeUser}
            />
          ) : (
            <StepGroupDetails
              groupName={groupName}
              setGroupName={setGroupName}
              description={description}
              setDescription={setDescription}
              avatar={avatar}
              setAvatar={setAvatar}
              avatarPreview={avatarPreview}
              setAvatarPreview={setAvatarPreview}
            />
          )}
        </div>

        {/* ── Error banner ───────────────────────────────────────────────── */}
        {createError && (
          <div className="mx-4 mb-2 px-3 py-2 bg-red-900/30 border border-red-700/50 rounded-lg text-red-300 text-xs">
            {createError?.data?.message || "Failed to create group. Please try again."}
          </div>
        )}

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <div className="px-4 py-4 border-t border-gray-700 shrink-0 flex items-center justify-between gap-3">
          <button
            onClick={handleBack}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white transition"
          >
            {step === 1 ? "Cancel" : "Back"}
          </button>

          {step === 1 ? (
            <button
              onClick={handleNext}
              disabled={!canProceedStep1}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition ${
                canProceedStep1
                  ? "bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95"
                  : "bg-gray-700 text-gray-500 cursor-not-allowed"
              }`}
            >
              Next
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={!canCreate || isLoading}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition ${
                canCreate && !isLoading
                  ? "bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95"
                  : "bg-gray-700 text-gray-500 cursor-not-allowed"
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Create Group
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
