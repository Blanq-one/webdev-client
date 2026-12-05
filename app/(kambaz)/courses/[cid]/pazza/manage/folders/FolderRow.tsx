"use client";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { FaPen, FaRegFolder, FaTrashCan } from "react-icons/fa6";
import { isApiError } from "../../../../../../lib/api";
import { usePazzaFoldersStore, type PazzaFolder } from "../../../../../store/pazzaFoldersStore";
import { folderInUseCount } from "../../client";
import { dangerButton, deleteButton, errorMessage, errorText, primaryButton, secondaryButton, textInput } from "../../ui";

export type RowMode = "view" | "rename" | "confirm-delete";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function FolderRow({
  cid,
  folder,
  mode,
  onModeChange,
  disabled,
  track,
  onNotice,
  onDeleted,
  selected,
  onSelect,
}: {
  cid: string;
  folder: PazzaFolder;
  mode: RowMode;
  onModeChange: (mode: RowMode) => void;
  disabled: boolean; // a request is in flight somewhere, or the list is refreshing
  track: (work: () => Promise<void>) => Promise<void>;
  onNotice: (message: string) => void;
  onDeleted: (folder: PazzaFolder) => void;
  selected: boolean; // ticked for "Delete selected"
  onSelect: (checked: boolean) => void;
}) {
  const renameFolder = usePazzaFoldersStore((state) => state.renameFolder);
  const deleteFolder = usePazzaFoldersStore((state) => state.deleteFolder);
  const [draft, setDraft] = useState(folder.name);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const rowRef = useRef<HTMLLIElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const renameRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const prevMode = useRef(mode);

  // Move focus with the mode: into the input, onto "Keep folder", and back to
  // the button that started it. Never steal focus from another row.
  useEffect(() => {
    const prev = prevMode.current;
    prevMode.current = mode;
    if (prev === mode) return;
    if (mode === "rename") {
      inputRef.current?.focus();
      inputRef.current?.select();
    } else if (mode === "confirm-delete") {
      keepRef.current?.focus();
    } else {
      const active = document.activeElement;
      if (active === document.body || rowRef.current?.contains(active)) {
        (prev === "rename" ? renameRef : deleteRef).current?.focus();
      }
    }
  }, [mode]);

  const inputId = `wd-pazza-rename-${folder._id}`;
  const errorId = `wd-pazza-folder-error-${folder._id}`;

  const startRename = () => {
    setDraft(folder.name);
    setError("");
    onModeChange("rename");
  };
  const startDelete = () => {
    setError("");
    onModeChange("confirm-delete");
  };
  const cancel = () => {
    setError("");
    onModeChange("view");
  };
  const cancelOnEscape = (e: KeyboardEvent) => {
    if (e.key === "Escape" && !saving) {
      e.preventDefault();
      cancel();
    }
  };

  const onSave = (e: FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    const trimmed = draft.trim();
    if (!trimmed) {
      setError("Folder name can't be blank.");
      inputRef.current?.focus();
      return;
    }
    if (trimmed === folder.name) {
      cancel(); // nothing changed
      return;
    }
    void track(async () => {
      setError("");
      setSaving(true);
      try {
        const renamed = await renameFolder(cid, folder._id, trimmed);
        onModeChange("view");
        onNotice(`Renamed “${folder.name}” to “${renamed.name}”.`);
      } catch (err) {
        if (isApiError(err, 404)) {
          onNotice(`“${folder.name}” no longer exists, so it was removed from the list.`);
          return;
        }
        setError(errorMessage(err)); // e.g. Folder "hw2" already exists
        inputRef.current?.focus();
      } finally {
        setSaving(false);
      }
    });
  };

  const onConfirmDelete = () => {
    if (disabled) return;
    void track(async () => {
      setError("");
      setSaving(true);
      try {
        await deleteFolder(cid, folder._id);
        onDeleted(folder);
      } catch (err) {
        if (isApiError(err, 404)) {
          onNotice(`“${folder.name}” was already deleted.`);
          return;
        }
        const count = folderInUseCount(err);
        setError(
          count !== null
            ? `“${folder.name}” is used by ${plural(count, "post")}, so it can't be deleted. Move those posts to another folder first.`
            : errorMessage(err)
        );
        onModeChange("view");
      } finally {
        setSaving(false);
      }
    });
  };

  return (
    <li
      ref={rowRef}
      id={`wd-pazza-folder-${folder._id}`}
      className="border-0 border-b border-solid border-neutral-200 py-3 last:border-b-0"
    >
      {mode === "rename" ? (
        <form onSubmit={onSave} noValidate className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <label htmlFor={inputId} className="sr-only">
              New name for {folder.name}
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              autoComplete="off"
              placeholder="Folder name"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (error) setError("");
              }}
              onKeyDown={cancelOnEscape}
              readOnly={saving}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className={textInput(Boolean(error))}
            />
            {error && (
              <p id={errorId} role="alert" className={errorText}>
                {error}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button type="submit" className={primaryButton} disabled={disabled}>
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" className={secondaryButton} onClick={cancel} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      ) : mode === "confirm-delete" ? (
        <div
          role="group"
          aria-label={`Confirm deleting ${folder.name}`}
          onKeyDown={cancelOnEscape}
          className="flex flex-col gap-2 rounded bg-red-50 p-2 sm:flex-row sm:items-center"
        >
          <p className="m-0 min-w-0 flex-1 text-sm break-words text-neutral-800">
            Delete <strong>{folder.name}</strong>? This can&apos;t be undone.
          </p>
          <div className="flex gap-2">
            <button type="button" className={dangerButton} onClick={onConfirmDelete} disabled={disabled}>
              {saving ? "Deleting…" : "Delete"}
            </button>
            <button ref={keepRef} type="button" className={secondaryButton} onClick={cancel} disabled={saving}>
              Keep folder
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm font-medium break-words text-neutral-900">
            <input
              type="checkbox"
              checked={selected}
              disabled={disabled}
              onChange={(e) => onSelect(e.target.checked)}
              aria-label={`Select ${folder.name}`}
              className="h-4 w-4 shrink-0 accent-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            />
            <FaRegFolder aria-hidden className="shrink-0 text-neutral-500" />
            <span className="min-w-0 break-words">{folder.name}</span>
          </label>
          <div className="flex gap-2">
            <button
              ref={renameRef}
              type="button"
              className={secondaryButton}
              onClick={startRename}
              disabled={disabled}
              aria-label={`Rename ${folder.name}`}
            >
              <FaPen aria-hidden />
              Rename
            </button>
            <button
              ref={deleteRef}
              type="button"
              className={deleteButton}
              onClick={startDelete}
              disabled={disabled}
              aria-label={`Delete ${folder.name}`}
              aria-describedby={error ? errorId : undefined}
            >
              <FaTrashCan aria-hidden />
              Delete
            </button>
          </div>
        </div>
      )}
      {mode === "view" && error && (
        <p id={errorId} role="alert" className={errorText}>
          {error}
        </p>
      )}
    </li>
  );
}
