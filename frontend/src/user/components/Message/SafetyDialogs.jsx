import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const REASONS = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'other', label: 'Something else' }
];

// Shared shell: backdrop, focus on open, Escape to close
function DialogShell({ title, onCancel, children }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (event) => { if (event.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return createPortal((
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button type="button" aria-label="Close dialog" onClick={onCancel} className="absolute inset-0 bg-black/45" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 text-gray-900 shadow-2xl outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        <h3 className="text-base font-semibold">{title}</h3>
        {children}
      </div>
    </div>
  ), document.body);
}

export function ConfirmDialog({ title, body, confirmLabel, danger = false, busy = false, onConfirm, onCancel }) {
  return (
    <DialogShell title={title} onCancel={onCancel}>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{body}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`rounded-lg px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#167b95] hover:bg-[#12677d]'}`}
        >
          {busy ? 'Please wait...' : confirmLabel}
        </button>
      </div>
    </DialogShell>
  );
}

export function ReportDialog({ title, busy = false, error = '', onSubmit, onCancel }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');

  return (
    <DialogShell title={title} onCancel={onCancel}>
      <fieldset className="mt-3 space-y-1">
        <legend className="sr-only">Reason</legend>
        {REASONS.map((item) => (
          <label key={item.value} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800">
            <input type="radio" name="report-reason" value={item.value} checked={reason === item.value} onChange={() => setReason(item.value)} className="accent-[#167b95]" />
            {item.label}
          </label>
        ))}
      </fieldset>
      <textarea
        value={details}
        maxLength={500}
        onChange={(event) => setDetails(event.target.value)}
        rows={3}
        placeholder="Add details (optional)"
        aria-label="Report details"
        className="mt-2 w-full resize-none rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-[#66c2dd] dark:border-gray-700 dark:bg-gray-950"
      />
      <p className="mt-1 text-right text-[11px] text-gray-500">{details.length}/500</p>
      {error && <p role="alert" className="mt-1 text-xs text-red-500">{error}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onSubmit(reason, details.trim())}
          disabled={!reason || busy}
          className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {busy ? 'Sending...' : 'Send report'}
        </button>
      </div>
    </DialogShell>
  );
}
