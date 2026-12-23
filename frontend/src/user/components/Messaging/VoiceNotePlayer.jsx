// === FILE 1 === VoiceNotePlayer.jsx
// Custom audio player for voice messages with waveform visualization

import { useState, useRef, useEffect, useCallback } from "react";

// ── helpers ─────────────────────────────────────────────────────────────────

function formatDuration(seconds) {
  if (!isFinite(seconds) || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Generate random bar heights once on mount for visual waveform effect
function generateBars(count = 40) {
  return Array.from({ length: count }, () => Math.random() * 0.7 + 0.15);
}

// ── component ────────────────────────────────────────────────────────────────

/**
 * VoiceNotePlayer
 * Props:
 *   src      {string}  — audio source URL
 *   duration {number}  — optional known duration in seconds (used before metadata loads)
 */
export default function VoiceNotePlayer({ src, duration: propDuration }) {
  const audioRef = useRef(null);
  const progressBarRef = useRef(null);

  const [bars] = useState(() => generateBars(40));
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(propDuration || 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  // Sync duration from prop until metadata loads
  useEffect(() => {
    if (propDuration && !duration) setDuration(propDuration);
  }, [propDuration]);

  // ── audio event handlers ────────────────────────────────────────────────

  const handleLoadedMetadata = () => {
    const d = audioRef.current?.duration;
    if (d && isFinite(d)) setDuration(d);
    setLoading(false);
  };

  const handleTimeUpdate = () => {
    setCurrentTime(audioRef.current?.currentTime || 0);
  };

  const handleEnded = () => {
    setPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  const handleError = () => {
    setError(true);
    setLoading(false);
    setPlaying(false);
  };

  const handleCanPlay = () => {
    setLoading(false);
  };

  // ── play / pause ─────────────────────────────────────────────────────────

  const togglePlay = useCallback(async () => {
    if (!audioRef.current || error) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      setLoading(true);
      try {
        await audioRef.current.play();
        setPlaying(true);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
  }, [playing, error]);

  // ── seek via progress bar click ──────────────────────────────────────────

  const handleSeek = useCallback(
    (e) => {
      if (!audioRef.current || !duration) return;
      const rect = progressBarRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const newTime = ratio * duration;
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    },
    [duration]
  );

  // ── derived values ────────────────────────────────────────────────────────

  const progress = duration > 0 ? currentTime / duration : 0;
  const remaining = duration - currentTime;

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex items-center gap-3 bg-white/10 rounded-2xl px-3 py-2.5 min-w-[220px] max-w-[320px] select-none">
      {/* Hidden HTML5 audio element */}
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onError={handleError}
        onCanPlay={handleCanPlay}
        onWaiting={() => setLoading(true)}
        className="hidden"
      />

      {/* Play / pause button */}
      <button
        onClick={togglePlay}
        disabled={error}
        className={`w-9 h-9 flex items-center justify-center rounded-full flex-shrink-0 transition ${
          error
            ? "bg-red-500/30 cursor-not-allowed"
            : "bg-white/20 hover:bg-white/30 active:scale-95"
        }`}
        aria-label={playing ? "Pause voice note" : "Play voice note"}
      >
        {loading ? (
          // Spinner
          <svg
            className="w-4 h-4 animate-spin text-white"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"
            />
          </svg>
        ) : error ? (
          // Error icon
          <svg className="w-4 h-4 text-red-300 fill-current" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
          </svg>
        ) : playing ? (
          // Pause icon
          <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
          </svg>
        ) : (
          // Play icon
          <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      {/* Waveform + progress */}
      <div className="flex-1 flex flex-col gap-1.5">
        {/* Waveform bars acting as progress visualizer */}
        <div
          ref={progressBarRef}
          className="relative flex items-center gap-[2px] h-8 cursor-pointer"
          onClick={handleSeek}
          role="slider"
          aria-label="Seek audio"
          aria-valuemin={0}
          aria-valuemax={duration}
          aria-valuenow={currentTime}
        >
          {bars.map((height, i) => {
            const barProgress = i / bars.length;
            const isPast = barProgress < progress;
            return (
              <div
                key={i}
                className={`flex-1 rounded-full transition-colors duration-75 ${
                  isPast ? "bg-white" : "bg-white/30"
                }`}
                style={{ height: `${height * 100}%` }}
              />
            );
          })}
        </div>

        {/* Time display */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-white/70 font-mono">
            {formatDuration(currentTime)}
          </span>
          <span className="text-[10px] text-white/50 font-mono">
            {formatDuration(duration > 0 ? remaining : (propDuration || 0))}
          </span>
        </div>
      </div>
    </div>
  );
}
