"use client";
import { ReactNode, useEffect, useRef } from "react";
import { dangerButton, errorText, secondaryButton } from "./ui";

// "Delete this …?" shown in place, not window.confirm. Focus starts on Cancel
// (the safe choice); Escape cancels. The caller puts focus back where it was.
export default function ConfirmInline({
  id,
  children,
  confirmLabel,
  busyLabel,
  busy,
  disabled = false,
  error,
  onConfirm,
  onCancel,
}: {
  id: string;
  children: ReactNode; // the question
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  disabled?: boolean; // another write in this section is in flight
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <div
      id={id}
      role="group"
      aria-labelledby={`${id}-text`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !busy) {
          e.preventDefault();
          e.stopPropagation();
          onCancel();
        }
      }}
      className="mt-2 rounded border border-solid border-red-200 bg-red-50 p-3"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <p id={`${id}-text`} className="m-0 min-w-0 flex-1 text-sm break-words text-neutral-800">
          {children}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={dangerButton} disabled={busy || disabled} onClick={onConfirm}>
            {busy ? busyLabel : confirmLabel}
          </button>
          <button ref={cancelRef} type="button" className={secondaryButton} disabled={busy} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className={errorText}>
          {error}
        </p>
      )}
    </div>
  );
}
