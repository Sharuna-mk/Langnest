// === FILE 2 === MediaGallery.jsx
// Grid gallery of all media in a conversation with tabs, infinite scroll, and lightbox

import { useState, useEffect, useRef, useCallback } from "react";
import { useGetChatMediaQuery } from "../../../store/api/chatApi";

// ── helpers ─────────────────────────────────────────────────────────────────

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function fileIcon(filename) {
  const ext = (filename || "").split(".").pop().toLowerCase();
  if (ext === "pdf") return (
    <svg className="w-6 h-6 text-red-400 fill-current" viewBox="0 0 24 24">
      <path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z"/>
    </svg>
  );
  if (["doc", "docx"].includes(ext)) return (
    <svg className="w-6 h-6 text-blue-400 fill-current" viewBox="0 0 24 24">
      <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
    </svg>
  );
  if (["zip", "rar", "7z"].includes(ext)) return (
    <svg className="w-6 h-6 text-yellow-400 fill-current" viewBox="0 0 24 24">
      <path d="M20 6h-2.18c.07-.44.18-.88.18-1.36C18 2.54 15.9.5 13.5.5c-1.32 0-2.5.56-3.36 1.46L9 3.09 7.86 1.96C7 1.06 5.82.5 4.5.5 2.1.5 0 2.54 0 4.64c0 .48.11.92.18 1.36H0l-3 7v4h2v8h22v-8h2v-4L20 6zm-7.5-3c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5S11 5.33 11 4.5 11.67 3 12.5 3z"/>
    </svg>
  );
  return (
    <svg className="w-6 h-6 text-gray-400 fill-current" viewBox="0 0 24 24">
      <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/>
    </svg>
  );
}

// ── Lightbox component ────────────────────────────────────────────────────────

function Lightbox({ items, currentIndex, onClose, onPrev, onNext }) {
  const item = items[currentIndex];
  if (!item) return null;

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowLeft") onPrev();
      else if (e.key === "ArrowRight") onNext();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onPrev, onNext, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Close */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition z-10"
        aria-label="Close lightbox"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Prev */}
      {currentIndex > 0 && (
        <button
          onClick={(e) => { e.stopPropagation(); onPrev(); }}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition z-10"
          aria-label="Previous"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* Next */}
      {currentIndex < items.length - 1 && (
        <button
          onClick={(e) => { e.stopPropagation(); onNext(); }}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition z-10"
          aria-label="Next"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* Media */}
      <div
        className="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {item.type === "video" ? (
          <video
            src={item.url}
            controls
            autoPlay
            className="max-w-full max-h-[85vh] rounded-lg object-contain"
          />
        ) : (
          <img
            src={item.url}
            alt={item.name || "media"}
            className="max-w-full max-h-[85vh] rounded-lg object-contain"
          />
        )}
      </div>

      {/* Counter */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/60 text-sm">
        {currentIndex + 1} / {items.length}
      </div>
    </div>
  );
}

// ── Tab definitions ───────────────────────────────────────────────────────────

const TABS = [
  { key: "photo", label: "Photos" },
  { key: "video", label: "Videos" },
  { key: "file", label: "Files" },
  { key: "link", label: "Links" },
];

// ── Main component ────────────────────────────────────────────────────────────

/**
 * MediaGallery
 * Props:
 *   conversationId {string} — the chat ID whose media to load
 */
export default function MediaGallery({ conversationId }) {
  const [activeTab, setActiveTab] = useState("photo");
  const [page, setPage] = useState(1);
  const [allItems, setAllItems] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [lightbox, setLightbox] = useState(null); // { items, index }

  const observerRef = useRef(null);
  const sentinelRef = useRef(null);

  // Reset when tab or conversation changes
  useEffect(() => {
    setPage(1);
    setAllItems([]);
    setHasMore(true);
  }, [activeTab, conversationId]);

  const { data, isFetching, isError } = useGetChatMediaQuery(
    { chatId: conversationId, type: activeTab, page },
    { skip: !conversationId }
  );

  // Accumulate pages
  useEffect(() => {
    if (!data) return;
    const incoming = data.items || data.media || data.results || data || [];
    const list = Array.isArray(incoming) ? incoming : [];
    setAllItems((prev) => (page === 1 ? list : [...prev, ...list]));
    const totalPages = data.totalPages || data.pages || 1;
    setHasMore(page < totalPages && list.length > 0);
  }, [data, page]);

  // Infinite scroll observer
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    if (!sentinelRef.current || !hasMore || isFetching) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetching && hasMore) {
          setPage((p) => p + 1);
        }
      },
      { threshold: 0.1 }
    );
    observerRef.current.observe(sentinelRef.current);

    return () => observerRef.current?.disconnect();
  }, [hasMore, isFetching, allItems.length]);

  // ── lightbox helpers ──────────────────────────────────────────────────────

  const openLightbox = useCallback((items, index) => {
    setLightbox({ items, index });
  }, []);

  const closeLightbox = useCallback(() => setLightbox(null), []);

  const lightboxPrev = useCallback(() => {
    setLightbox((lb) =>
      lb && lb.index > 0 ? { ...lb, index: lb.index - 1 } : lb
    );
  }, []);

  const lightboxNext = useCallback(() => {
    setLightbox((lb) =>
      lb && lb.index < lb.items.length - 1 ? { ...lb, index: lb.index + 1 } : lb
    );
  }, []);

  // ── renderers ─────────────────────────────────────────────────────────────

  const renderPhotoVideoGrid = (type) => {
    const gridItems = allItems.map((item) => ({
      url: item.url || item.imageUrl || item.videoUrl || item.src,
      name: item.fileName || item.name || "",
      type,
    }));

    if (gridItems.length === 0 && !isFetching) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-gray-500">
          <svg className="w-12 h-12 mb-3 opacity-40" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3 16.5V18a2.25 2.25 0 002.25 2.25h13.5A2.25 2.25 0 0021 18v-1.5M16.5 6a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM21 7.5H3" />
          </svg>
          <p className="text-sm">No {type === "photo" ? "photos" : "videos"} yet</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-3 gap-1 p-2">
        {gridItems.map((item, i) => (
          <button
            key={i}
            onClick={() => openLightbox(gridItems, i)}
            className="relative aspect-square rounded overflow-hidden bg-gray-800 group"
            aria-label={`Open ${item.name || "media"}`}
          >
            {type === "video" ? (
              <>
                <video
                  src={item.url}
                  className="w-full h-full object-cover"
                  muted
                  preload="metadata"
                />
                {/* Play overlay */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition">
                  <svg className="w-8 h-8 text-white fill-current drop-shadow" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </>
            ) : (
              <img
                src={item.url}
                alt={item.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                loading="lazy"
              />
            )}
          </button>
        ))}
      </div>
    );
  };

  const renderFiles = () => {
    if (allItems.length === 0 && !isFetching) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-gray-500">
          <svg className="w-12 h-12 mb-3 opacity-40" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
          <p className="text-sm">No files shared yet</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1 p-2">
        {allItems.map((item, i) => {
          const name = item.fileName || item.name || "File";
          const size = item.fileSize || item.size;
          const url = item.fileUrl || item.url || item.src;
          const date = item.createdAt || item.date;

          return (
            <div
              key={i}
              className="flex items-center gap-3 bg-gray-800/60 hover:bg-gray-700/60 transition rounded-lg px-3 py-2.5"
            >
              <div className="flex-shrink-0">{fileIcon(name)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-100 font-medium truncate">{name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  {size && <span className="text-xs text-gray-400">{formatFileSize(size)}</span>}
                  {date && (
                    <>
                      <span className="text-gray-600 text-xs">·</span>
                      <span className="text-xs text-gray-400">{formatDate(date)}</span>
                    </>
                  )}
                </div>
              </div>
              {url && (
                <a
                  href={url}
                  download={name}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-gray-600 hover:bg-indigo-600 text-white transition"
                  aria-label={`Download ${name}`}
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M19 9h-4V3H9v6H5l7 7 7-7zm-8 2V5h2v6h1.17L12 13.17 9.83 11H11zm-6 7h14v2H5v-2z" />
                  </svg>
                </a>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderLinks = () => {
    if (allItems.length === 0 && !isFetching) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-gray-500">
          <svg className="w-12 h-12 mb-3 opacity-40" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
          </svg>
          <p className="text-sm">No links shared yet</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-2 p-2">
        {allItems.map((item, i) => {
          const url = item.url || item.link || item.href;
          const title = item.title || item.name || url;
          const description = item.description || "";
          const preview = item.thumbnail || item.preview || item.imageUrl;
          const date = item.createdAt || item.date;

          return (
            <a
              key={i}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 bg-gray-800/60 hover:bg-gray-700/60 transition rounded-lg px-3 py-2.5 group"
            >
              {preview && (
                <img
                  src={preview}
                  alt={title}
                  className="w-14 h-14 rounded object-cover flex-shrink-0"
                  loading="lazy"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-indigo-400 group-hover:text-indigo-300 font-medium truncate transition">
                  {title}
                </p>
                {description && (
                  <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{description}</p>
                )}
                <p className="text-xs text-gray-600 mt-1 truncate">{url}</p>
                {date && (
                  <p className="text-xs text-gray-500 mt-0.5">{formatDate(date)}</p>
                )}
              </div>
              <svg className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          );
        })}
      </div>
    );
  };

  // ── main render ───────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white">
      {/* Tab bar */}
      <div className="flex items-center border-b border-gray-700 bg-gray-800 shrink-0">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-3 text-sm font-medium transition border-b-2 ${
              activeTab === tab.key
                ? "text-indigo-400 border-indigo-500"
                : "text-gray-400 hover:text-gray-200 border-transparent"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700">
        {isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <p className="text-sm text-red-400">Failed to load media</p>
          </div>
        ) : (
          <>
            {activeTab === "photo" && renderPhotoVideoGrid("photo")}
            {activeTab === "video" && renderPhotoVideoGrid("video")}
            {activeTab === "file" && renderFiles()}
            {activeTab === "link" && renderLinks()}

            {/* Infinite scroll sentinel */}
            <div ref={sentinelRef} className="h-4" />

            {/* Loading indicator */}
            {isFetching && (
              <div className="flex justify-center py-4">
                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {/* End of list */}
            {!hasMore && allItems.length > 0 && !isFetching && (
              <p className="text-center text-xs text-gray-600 py-3">No more items</p>
            )}
          </>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <Lightbox
          items={lightbox.items}
          currentIndex={lightbox.index}
          onClose={closeLightbox}
          onPrev={lightboxPrev}
          onNext={lightboxNext}
        />
      )}
    </div>
  );
}
