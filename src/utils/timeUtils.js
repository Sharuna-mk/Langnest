// =============================================================================
// FILE 2: src/utils/timeUtils.js
// Lightweight time-formatting helpers for chat UI
// =============================================================================

import { format, isToday as dateFnsIsToday, isYesterday as dateFnsIsYesterday } from 'date-fns';

/**
 * Return a very short relative distance string.
 * - Within 1 hour  → "Xm"
 * - Within 24 hrs  → "Xh"
 * - Within 7 days  → "Xd"
 * - Within 52 wks  → "Xw"
 * - Older          → "Jan 15"
 * @param {Date|string|number} date
 * @returns {string}
 */
export function formatDistanceShort(date) {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';

  const now = Date.now();
  const diffMs = now - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);

  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  if (diffHour < 24) return `${diffHour}h`;
  if (diffDay < 7) return `${diffDay}d`;
  if (diffWeek < 52) return `${diffWeek}w`;

  return format(d, 'MMM d');
}

/**
 * Return true if the given date is today (in local time).
 * @param {Date|string|number} date
 * @returns {boolean}
 */
export function isToday(date) {
  const d = new Date(date);
  if (isNaN(d.getTime())) return false;
  return dateFnsIsToday(d);
}

/**
 * Return true if the given date is yesterday (in local time).
 * @param {Date|string|number} date
 * @returns {boolean}
 */
export function isYesterday(date) {
  const d = new Date(date);
  if (isNaN(d.getTime())) return false;
  return dateFnsIsYesterday(d);
}

/**
 * Format a "last seen" timestamp for display in user presence indicators.
 *
 * Rules:
 * - null / undefined / invalid  → "Active now"  (treat as currently online)
 * - Within 60 seconds           → "Active now"
 * - Within 60 minutes           → "Active Xm ago"
 * - Same calendar day           → "Active today at 2:30 PM"
 * - Yesterday                   → "Active yesterday at 2:30 PM"
 * - Within last 7 days          → "Active Mon at 2:30 PM"
 * - Older                       → "Active on Jan 15"
 *
 * @param {Date|string|number|null} date
 * @returns {string}
 */
export function formatLastSeen(date) {
  if (!date) return 'Active now';

  const d = new Date(date);
  if (isNaN(d.getTime())) return 'Active now';

  const now = Date.now();
  const diffMs = now - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Active now';
  if (diffMin < 60) return `Active ${diffMin}m ago`;

  const timeStr = format(d, 'h:mm a'); // e.g. "2:30 PM"

  if (dateFnsIsToday(d)) return `Active today at ${timeStr}`;
  if (dateFnsIsYesterday(d)) return `Active yesterday at ${timeStr}`;
  if (diffDay < 7) return `Active ${format(d, 'EEE')} at ${timeStr}`; // "Active Mon at 2:30 PM"

  return `Active on ${format(d, 'MMM d')}`;
}
