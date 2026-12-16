import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { selectSelectedConversation } from '../../../store/slices/chatSlice';
import UserDiscoverySidebar from './UserDiscoverySidebar';
import ConversationList from './ConversationList';
import ChatWindow from './ChatWindow';

function EmptyChatPlaceholder() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-gray-900 text-gray-400 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="w-16 h-16 mb-4 text-gray-600"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.758 9.758 0 01-4.255-.973L3 20l1.293-3.88C3.478 14.91 3 13.5 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
      <p className="text-lg font-semibold text-gray-300">Your messages</p>
      <p className="text-sm mt-1 text-center px-8">
        Select a conversation or search for someone to start chatting.
      </p>
    </div>
  );
}

function ProfilePanel({ onClose }) {
  return (
    <div className="flex flex-col h-full bg-gray-900 p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-white font-semibold text-lg">Profile</h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors"
          aria-label="Close profile panel"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
        Profile details coming soon
      </div>
    </div>
  );
}

// Tab button used in the mobile top tab bar.
function MobileTabButton({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center flex-1 py-2 transition-colors ${
        active ? 'text-blue-400 border-b-2 border-blue-400' : 'text-gray-400 hover:text-gray-200'
      }`}
      aria-label={label}
    >
      {icon}
      <span className="text-xs mt-0.5">{label}</span>
    </button>
  );
}

export default function MessagingLayout() {
  const selectedConversation = useSelector(selectSelectedConversation);
  const [showProfilePanel, setShowProfilePanel] = useState(false);

  // Mobile active view: 'search' | 'conversations' | 'chat' | 'profile'
  const [mobileView, setMobileView] = useState('conversations');

  const toggleProfilePanel = () => setShowProfilePanel((prev) => !prev);

  const handleMobileConversationSelect = () => {
    setMobileView('chat');
  };

  return (
    /*
     * On mobile the outer container must not fill the full viewport height
     * because Userhome renders a fixed global bottom nav (≈56 px).
     * `h-[calc(100dvh-56px)]` reserves that space so the messaging UI and
     * the global nav sit flush without overlapping.
     * On md+ screens the sidebar restores the full `h-screen` layout.
     */
    <div className="flex flex-col h-[calc(100dvh-56px)] md:h-screen md:flex-row bg-gray-900 text-white overflow-hidden">

      {/* ── DESKTOP LAYOUT ──────────────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-80 border-r border-gray-700 bg-gray-800 shrink-0">
        <UserDiscoverySidebar />
      </aside>

      <div className="hidden md:flex flex-col w-96 border-r border-gray-700 shrink-0">
        <ConversationList />
      </div>

      <main className="hidden md:flex flex-1 flex-col min-w-0">
        {selectedConversation ? (
          <ChatWindow
            showProfilePanel={showProfilePanel}
            onToggleProfilePanel={toggleProfilePanel}
          />
        ) : (
          <EmptyChatPlaceholder />
        )}
      </main>

      {showProfilePanel && (
        <aside className="hidden lg:flex flex-col w-80 border-l border-gray-700 shrink-0">
          <ProfilePanel onClose={() => setShowProfilePanel(false)} />
        </aside>
      )}

      {/* ── MOBILE LAYOUT ───────────────────────────────────────────── */}
      {/*
       * Tab bar is at the TOP (Search · Chats · Chat) so the global
       * bottom nav remains fully accessible without any overlap.
       */}
      <div className="flex md:hidden flex-col flex-1 min-h-0">

        {/* Mobile top tab bar */}
        <nav className="flex items-stretch border-b border-gray-700 bg-gray-800 shrink-0">
          <MobileTabButton
            label="Search"
            active={mobileView === 'search'}
            onClick={() => setMobileView('search')}
            icon={
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
                />
              </svg>
            }
          />

          <MobileTabButton
            label="Chats"
            active={mobileView === 'conversations'}
            onClick={() => setMobileView('conversations')}
            icon={
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.758 9.758 0 01-4.255-.973L3 20l1.293-3.88C3.478 14.91 3 13.5 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            }
          />

          <MobileTabButton
            label="Chat"
            active={mobileView === 'chat'}
            onClick={() => setMobileView('chat')}
            icon={
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 8h2a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2v-8a2 2 0 012-2h2m8-4H7a2 2 0 00-2 2v4h14V6a2 2 0 00-2-2z"
                />
              </svg>
            }
          />
        </nav>

        {/* Mobile panel area — fills the remaining height */}
        <div className="flex-1 overflow-hidden relative">
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              mobileView === 'search'
                ? 'opacity-100 z-10 pointer-events-auto'
                : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <UserDiscoverySidebar onUserSelect={handleMobileConversationSelect} />
          </div>

          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              mobileView === 'conversations'
                ? 'opacity-100 z-10 pointer-events-auto'
                : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <ConversationList onConversationSelect={handleMobileConversationSelect} />
          </div>

          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              mobileView === 'chat'
                ? 'opacity-100 z-10 pointer-events-auto'
                : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {selectedConversation ? (
              <ChatWindow
                showProfilePanel={false}
                onToggleProfilePanel={() => setMobileView('profile')}
                onBack={() => setMobileView('conversations')}
                isMobile
              />
            ) : (
              <EmptyChatPlaceholder />
            )}
          </div>

          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              mobileView === 'profile'
                ? 'opacity-100 z-10 pointer-events-auto'
                : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <ProfilePanel onClose={() => setMobileView('chat')} />
          </div>
        </div>
      </div>
    </div>
  );
}
