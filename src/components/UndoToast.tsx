import { useEffect, useRef } from 'react';

export interface UndoToastProps {
  /** What was removed, already in words: "CPE363" or "7 courses". */
  what: string;
  onUndo: () => void;
  onDismiss: () => void;
  /** Milliseconds before the toast clears itself. */
  timeout?: number;
}

/**
 * One shared toast for both removals.
 *
 * `role="status"` plus a polite live region means a screen reader announces the
 * removal without stealing focus, and the Undo button sits in the message so the
 * action is recoverable from the keyboard as well as the mouse. The toast is
 * removed from the DOM when it times out rather than hidden, so a stale
 * announcement is never re-read.
 */
export default function UndoToast({ what, onUndo, onDismiss, timeout = 5000 }: UndoToastProps) {
  const undoRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(onDismiss, timeout);
    return () => window.clearTimeout(timer);
  }, [onDismiss, timeout, what]);

  return (
    <div className="toast" role="status" aria-live="polite">
      <p className="toast-text">
        Removed {what} <span aria-hidden="true">·</span>
      </p>
      <button type="button" className="btn btn-toast" ref={undoRef} onClick={onUndo}>
        Undo
        <span className="sr-only"> removing {what}</span>
      </button>
      <button type="button" className="btn btn-toast" onClick={onDismiss}>
        <span className="sr-only">Dismiss notification</span>
        <span aria-hidden="true">Dismiss</span>
      </button>
    </div>
  );
}
