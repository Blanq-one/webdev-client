"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { isBlankText } from "../../../permissions";
import { errorMessage, errorText, primaryButton, secondaryButton, textArea } from "../../../ui";

// A labeled plain-text box with a submit button (and Cancel when onCancel is
// given), for follow-ups: a new thread, a reply, or an edit. What you type is
// sent as text and shown as text, never as HTML. Ctrl+Enter (or Cmd+Enter)
// submits; Escape cancels while nothing has been typed.
export default function PlainTextForm({
  id,
  label,
  hideLabel = false,
  placeholder,
  initialText = "",
  submitLabel,
  busyLabel,
  busy,
  disabled,
  emptyMessage,
  autoFocus = false,
  onSubmit,
  onCancel,
}: {
  id: string;
  label: string;
  hideLabel?: boolean; // the label is for screen readers only
  placeholder: string;
  initialText?: string;
  submitLabel: string;
  busyLabel: string;
  busy: boolean; // this form's write is in flight
  disabled: boolean; // any write in the section is in flight
  emptyMessage: string;
  autoFocus?: boolean;
  // Resolves to true to empty the box (a new thread); throws to show an error.
  onSubmit: (text: string) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const errorId = `${id}-error`;

  useEffect(() => {
    if (!autoFocus) return;
    const box = ref.current;
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length); // caret at the end
  }, [autoFocus]);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || disabled) return;
    if (isBlankText(text)) {
      flushSync(() => setError(emptyMessage));
      ref.current?.focus();
      return;
    }
    setError(null);
    try {
      if (await onSubmit(text.trim())) setText("");
    } catch (err) {
      setError(errorMessage(err)); // the text stays in the box
    }
  };

  return (
    <form id={id} noValidate onSubmit={submit} className="min-w-0">
      <label htmlFor={`${id}-text`} className={hideLabel ? "sr-only" : "mb-1 block text-sm font-semibold text-neutral-800"}>
        {label}
      </label>
      <textarea
        ref={ref}
        id={`${id}-text`}
        value={text}
        placeholder={placeholder}
        rows={3}
        required
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        readOnly={busy}
        onChange={(e) => {
          setText(e.target.value);
          if (error && !isBlankText(e.target.value)) setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            void submit();
          } else if (e.key === "Escape" && onCancel && text === initialText) {
            e.preventDefault();
            onCancel();
          }
        }}
        className={textArea(Boolean(error))}
      />
      {error && (
        <p id={errorId} role="alert" className={errorText}>
          {error}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="submit" className={primaryButton} disabled={disabled}>
          {busy ? busyLabel : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className={secondaryButton} disabled={busy} onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
