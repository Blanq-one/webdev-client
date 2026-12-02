"use client";
import { FormEvent, useRef, useState } from "react";
import { FaPlus } from "react-icons/fa6";
import { usePazzaFoldersStore, type PazzaFolder } from "../../../../../store/pazzaFoldersStore";
import { errorMessage, errorText, primaryButton, textInput } from "../../ui";

const INPUT_ID = "wd-pazza-new-folder";
const ERROR_ID = "wd-pazza-new-folder-error";

export default function AddFolderForm({
  cid,
  disabled,
  busy,
  track,
  onAdded,
}: {
  cid: string;
  disabled: boolean; // the list isn't loaded, so there's nothing to add to yet
  busy: boolean; // some folder request is in flight
  track: (work: () => Promise<void>) => Promise<void>;
  onAdded: (folder: PazzaFolder) => void;
}) {
  const addFolder = usePazzaFoldersStore((state) => state.addFolder);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (disabled || busy) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a folder name.");
      inputRef.current?.focus();
      return;
    }
    void track(async () => {
      setError("");
      setSaving(true);
      try {
        const folder = await addFolder(cid, trimmed);
        setName("");
        onAdded(folder);
      } catch (err) {
        setError(errorMessage(err)); // e.g. Folder "hw1" already exists
      } finally {
        setSaving(false);
        inputRef.current?.focus();
      }
    });
  };

  return (
    <form id="wd-pazza-add-folder" onSubmit={onSubmit} noValidate className="mb-5">
      <label htmlFor={INPUT_ID} className="mb-1 block text-sm font-semibold text-neutral-800">
        New folder
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <input
            ref={inputRef}
            id={INPUT_ID}
            type="text"
            autoComplete="off"
            placeholder="e.g. hw7 or lecture_notes"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError("");
            }}
            disabled={disabled}
            readOnly={saving}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? ERROR_ID : undefined}
            className={textInput(Boolean(error))}
          />
          {error && (
            <p id={ERROR_ID} role="alert" className={errorText}>
              {error}
            </p>
          )}
        </div>
        <button type="submit" id="wd-pazza-add-folder-btn" className={primaryButton} disabled={disabled || busy}>
          <FaPlus aria-hidden />
          {saving ? "Adding…" : "Add folder"}
        </button>
      </div>
    </form>
  );
}
