"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaRegFolderOpen } from "react-icons/fa6";
import { usePazzaFoldersStore, type PazzaFolder } from "../../../../../store/pazzaFoldersStore";
import AddFolderForm from "./AddFolderForm";
import FolderRow, { type RowMode } from "./FolderRow";
import { isApiError } from "../../../../../../lib/api";
import ConfirmInline from "../../ConfirmInline";
import { folderInUseCount } from "../../client";
import { deleteButton, errorMessage, linkClass, secondaryButton } from "../../ui";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function FolderManager({ cid }: { cid: string }) {
  const slot = usePazzaFoldersStore((state) => state.byCourse[cid]);
  const loadFolders = usePazzaFoldersStore((state) => state.loadFolders);
  const [active, setActive] = useState<{ fid: string; mode: RowMode } | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [selected, setSelected] = useState<string[]>([]); // folder ids ticked for "Delete selected"
  const [confirmingBulk, setConfirmingBulk] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const deleteFolder = usePazzaFoldersStore((state) => state.deleteFolder);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const bulkButtonRef = useRef<HTMLButtonElement>(null);

  // Always ask the server when the page opens. A list cached from an earlier
  // visit stays on screen (read-only) until the fresh one arrives.
  useEffect(() => {
    void loadFolders(cid);
  }, [cid, loadFolders]);

  // One write at a time: every write control is disabled while one is in
  // flight, and the ref also stops a double submit before the re-render.
  const track = useCallback(async (work: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await work();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const folders = slot?.folders ?? null;
  const status = slot?.status ?? "loading";
  const ready = status === "ready" && folders !== null;
  const refreshing = status === "loading" && folders !== null;

  const onAdded = useCallback((folder: PazzaFolder) => setNotice(`Added “${folder.name}”.`), []);
  const onDeleted = (folder: PazzaFolder) => {
    setActive(null);
    setNotice(`Deleted “${folder.name}”.`);
    headingRef.current?.focus(); // the row (and the focused button) is gone
  };

  // Ticks for folders that were deleted some other way are ignored.
  const chosen = (folders ?? []).filter((f) => selected.includes(f._id));
  const allChosen = folders !== null && folders.length > 0 && chosen.length === folders.length;
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = chosen.length > 0 && !allChosen;
  });

  const toggleOne = (fid: string, checked: boolean) =>
    setSelected((current) => (checked ? [...current.filter((id) => id !== fid), fid] : current.filter((id) => id !== fid)));
  const toggleAll = (checked: boolean) => setSelected(checked ? (folders ?? []).map((f) => f._id) : []);

  // One request at a time. A folder the server refuses (409, still used by
  // posts) is kept and reported; the others carry on.
  const deleteSelected = () => {
    const targets = chosen;
    void track(async () => {
      setBulkDeleting(true);
      let deleted = 0;
      let gone = 0;
      const inUse: string[] = [];
      const failed: string[] = [];
      for (const folder of targets) {
        try {
          await deleteFolder(cid, folder._id);
          deleted++;
        } catch (err) {
          const count = folderInUseCount(err);
          if (count !== null) inUse.push(`“${folder.name}” is used by ${plural(count, "post")}.`);
          else if (isApiError(err, 404)) gone++;
          else if (isApiError(err, 401)) {
            failed.push(errorMessage(err));
            break; // signed out: the rest would fail the same way
          } else failed.push(`“${folder.name}”: ${errorMessage(err)}`);
        }
      }
      setBulkDeleting(false);
      setConfirmingBulk(false);
      setActive(null);
      setSelected([]);
      setNotice(
        [
          `Deleted ${deleted}.`,
          ...inUse,
          ...(gone > 0 ? [`${plural(gone, "folder")} already gone.`] : []),
          ...(failed.length > 0 ? [`Couldn't delete: ${failed.join("; ")}`] : []),
        ].join(" ")
      );
      headingRef.current?.focus(); // the checked rows (and the buttons) may be gone
    });
  };

  let body;
  if (status === "error") {
    body = (
      <div id="wd-pazza-folders-error" role="alert" className="rounded border border-solid border-red-200 bg-red-50 p-4">
        <p className="m-0 mb-3 text-sm text-red-800">
          <strong>Couldn&apos;t load folders.</strong> {slot?.error}
        </p>
        <button type="button" id="wd-pazza-folders-retry" className={secondaryButton} onClick={() => void loadFolders(cid)}>
          Try again
        </button>
      </div>
    );
  } else if (!folders) {
    body = (
      <div id="wd-pazza-folders-loading" role="status">
        <span className="sr-only">Loading folders…</span>
        <ul aria-hidden className="m-0 list-none p-0">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex items-center gap-3 border-0 border-b border-solid border-neutral-200 py-3 last:border-b-0">
              <span className="h-4 w-28 animate-pulse rounded bg-neutral-200" />
              <span className="ml-auto hidden h-10 w-44 animate-pulse rounded bg-neutral-100 sm:block" />
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (folders.length === 0) {
    body = (
      <div id="wd-pazza-folders-empty" className="rounded border border-dashed border-neutral-300 px-4 py-8 text-center">
        <FaRegFolderOpen aria-hidden className="mx-auto mb-2 block text-2xl text-neutral-400" />
        <p className="m-0 font-semibold text-neutral-800">No folders yet</p>
        <p className="m-0 mt-1 text-sm text-neutral-600">
          Add one above. Every post needs a folder, so students can&apos;t post until there is at least one.
        </p>
      </div>
    );
  } else {
    body = (
      <>
      <div id="wd-pazza-folder-bulk" className="flex flex-wrap items-center gap-3 border-0 border-b border-solid border-neutral-200 py-1">
        <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-neutral-800">
          <input
            ref={selectAllRef}
            type="checkbox"
            id="wd-pazza-folders-select-all"
            checked={allChosen}
            disabled={busy || !ready}
            onChange={(e) => toggleAll(e.target.checked)}
            className="h-4 w-4 accent-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          />
          Select all
        </label>
        <button
          ref={bulkButtonRef}
          type="button"
          id="wd-pazza-folders-delete-selected"
          className={deleteButton}
          disabled={chosen.length === 0 || busy || !ready}
          aria-expanded={confirmingBulk && chosen.length > 0}
          aria-controls={confirmingBulk ? "wd-pazza-folders-bulk-confirm" : undefined}
          onClick={() => setConfirmingBulk((c) => !c)}
        >
          Delete selected{chosen.length > 0 ? ` (${chosen.length})` : ""}
        </button>
      </div>
      {confirmingBulk && chosen.length > 0 && (
        <ConfirmInline
          id="wd-pazza-folders-bulk-confirm"
          confirmLabel={`Delete ${plural(chosen.length, "folder")}`}
          busyLabel="Deleting…"
          busy={bulkDeleting}
          onConfirm={deleteSelected}
          onCancel={() => {
            setConfirmingBulk(false);
            bulkButtonRef.current?.focus();
          }}
        >
          Delete {plural(chosen.length, "selected folder")}? A folder that posts still use is kept. This can&apos;t be
          undone.
        </ConfirmInline>
      )}
      <ul id="wd-pazza-folder-list" className="m-0 list-none p-0">
        {folders.map((folder) => (
          <FolderRow
            key={folder._id}
            cid={cid}
            folder={folder}
            mode={active?.fid === folder._id ? active.mode : "view"}
            onModeChange={(mode) =>
              setActive((current) =>
                mode !== "view" ? { fid: folder._id, mode } : current?.fid === folder._id ? null : current
              )
            }
            disabled={busy || !ready}
            track={track}
            onNotice={setNotice}
            onDeleted={onDeleted}
            selected={selected.includes(folder._id)}
            onSelect={(checked) => toggleOne(folder._id, checked)}
          />
        ))}
      </ul>
      </>
    );
  }

  return (
    <div id="wd-pazza-manage-folders" className="w-full min-w-0 max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link href={`/courses/${cid}/pazza/manage`} id="wd-pazza-back-to-manage" className={linkClass}>
          ← Back to Manage Class
        </Link>
        <Link href={`/courses/${cid}/pazza`} id="wd-pazza-folders-qa-link" className={linkClass}>
          Go to Q&amp;A →
        </Link>
      </div>

      <section
        aria-labelledby="wd-pazza-folders-title"
        className="rounded border border-solid border-neutral-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <h2 id="wd-pazza-folders-title" className="m-0 text-lg font-semibold">
          Manage Folders
        </h2>
        <p className="m-0 mb-4 mt-1 text-sm text-neutral-600">
          Folders sort the posts in Q&amp;A. Every post goes in at least one folder.
        </p>

        <AddFolderForm cid={cid} disabled={!ready} busy={busy} track={track} onAdded={onAdded} />

        <div className="mb-1 flex items-baseline gap-2">
          <h3
            ref={headingRef}
            tabIndex={-1}
            id="wd-pazza-folders-heading"
            className="m-0 text-base font-semibold focus:outline-none"
          >
            Folders{folders ? ` (${folders.length})` : ""}
          </h3>
          {refreshing && <span className="text-xs text-neutral-500">Refreshing…</span>}
        </div>
        <p id="wd-pazza-folders-notice" role="status" className="m-0 mb-1 min-h-5 text-sm break-words text-green-700">
          {notice}
        </p>
        {body}
      </section>
    </div>
  );
}
