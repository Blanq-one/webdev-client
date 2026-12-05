"use client";
import Link from "next/link";
import { ReactNode, useEffect } from "react";
import { FaCheck } from "react-icons/fa6";
import { usePazzaFoldersStore } from "../../../../store/pazzaFoldersStore";
import { errorText, linkClass, secondaryButton } from "../ui";

export const FOLDERS_FIELDSET_ID = "wd-pazza-post-folders";

const chipClass =
  "inline-flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-full border border-solid px-4 text-sm " +
  "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-500 " +
  "has-checked:border-red-600 has-checked:bg-red-600 has-checked:text-white " +
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-red-600";

// Toggle chips (real checkboxes, visually hidden) built from the shared folder store.
export default function FolderPicker({
  cid,
  legend,
  selected,
  onChange,
  error,
  errorId,
  canManage,
}: {
  cid: string;
  legend: ReactNode;
  selected: string[];
  onChange: (ids: string[]) => void;
  error?: string;
  errorId: string;
  canManage: boolean; // Faculty: offer a link to Manage Folders
}) {
  const slot = usePazzaFoldersStore((state) => state.byCourse[cid]);
  const loadFolders = usePazzaFoldersStore((state) => state.loadFolders);

  // Fetch only if this course's folders aren't loaded (or loading) already.
  useEffect(() => {
    const current = usePazzaFoldersStore.getState().byCourse[cid];
    if (!current?.folders && current?.status !== "loading") void loadFolders(cid);
  }, [cid, loadFolders]);

  const folders = slot?.folders ?? null;
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  let body;
  if (slot?.status === "error") {
    body = (
      <div role="alert" className="rounded border border-solid border-red-200 bg-red-50 p-3 text-sm text-red-800">
        <p className="m-0 mb-2">
          <strong>Couldn&apos;t load folders.</strong> {slot.error}
        </p>
        <button type="button" className={secondaryButton} onClick={() => void loadFolders(cid)}>
          Try again
        </button>
      </div>
    );
  } else if (!folders) {
    body = (
      <div role="status" className="flex flex-wrap gap-2">
        <span className="sr-only">Loading folders…</span>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} aria-hidden className="h-10 w-20 animate-pulse rounded-full bg-neutral-200" />
        ))}
      </div>
    );
  } else if (folders.length === 0) {
    body = (
      <div id="wd-pazza-post-no-folders" className="rounded border border-solid border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        <p className="m-0">No folders exist yet. Ask your instructor to add some.</p>
        {canManage && (
          <p className="m-0 mt-1">
            You can add them in{" "}
            <Link href={`/courses/${cid}/pazza/manage/folders`} id="wd-pazza-post-manage-folders" className={linkClass}>
              Manage Folders
            </Link>
            .
          </p>
        )}
      </div>
    );
  } else {
    body = (
      <div className="flex flex-wrap gap-2">
        {folders.map((folder) => {
          const checked = selected.includes(folder._id);
          return (
            <label key={folder._id} className={chipClass}>
              <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggle(folder._id)} />
              {checked && <FaCheck aria-hidden className="shrink-0" />}
              <span className="min-w-0 break-words">{folder.name}</span>
            </label>
          );
        })}
      </div>
    );
  }

  return (
    <fieldset
      id={FOLDERS_FIELDSET_ID}
      aria-describedby={error ? errorId : undefined}
      className="m-0 min-w-0 border-0 p-0"
    >
      <legend className="mb-2 p-0 text-sm font-semibold text-neutral-800">{legend}</legend>
      {body}
      {/* Always offered to Faculty. (The empty state above has its own link.) */}
      {canManage && folders && folders.length > 0 && (
        <p className="m-0 mt-2">
          <Link href={`/courses/${cid}/pazza/manage/folders`} id="wd-pazza-post-manage-folders-link" className={linkClass}>
            Manage folders
          </Link>
        </p>
      )}
      {error && (
        <p id={errorId} className={errorText}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
