"use client";
import type { PazzaFolder } from "../client";
import { secondaryButton } from "../ui";

const LABEL_ID = "wd-pazza-folder-filter-label";

const chip = (active: boolean) =>
  "inline-flex min-h-9 max-w-full cursor-pointer items-center rounded-full border border-solid px-3 text-sm " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 " +
  (active
    ? "border-red-600 bg-red-600 font-medium text-white hover:bg-red-700"
    : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-500 hover:bg-neutral-50");

// Single-select: one folder at a time. Picking the active folder again, or All,
// clears the filter. A wrapping chip row, so it never scrolls sideways.
export default function FolderFilter({
  folders,
  status,
  error,
  active,
  onSelect,
  onRetry,
}: {
  folders: PazzaFolder[] | null;
  status: "loading" | "ready" | "error" | undefined;
  error: string | null;
  active: string; // folder id, "" for All
  onSelect: (folderId: string) => void;
  onRetry: () => void;
}) {
  let body;
  if (status === "error" && !folders) {
    body = (
      <div role="alert" className="rounded border border-solid border-red-200 bg-red-50 p-2 text-sm text-red-800">
        <p className="m-0 mb-2">Couldn&apos;t load folders. {error}</p>
        <button type="button" className={secondaryButton} onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  } else if (!folders) {
    body = (
      <div role="status" className="flex flex-wrap gap-1.5">
        <span className="sr-only">Loading folders…</span>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} aria-hidden className="h-9 w-14 animate-pulse rounded-full bg-neutral-200" />
        ))}
      </div>
    );
  } else {
    body = (
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          id="wd-pazza-folder-all"
          aria-pressed={active === ""}
          onClick={() => active !== "" && onSelect("")}
          className={chip(active === "")}
        >
          All
        </button>
        {folders.map((folder) => {
          const on = active === folder._id;
          return (
            <button
              key={folder._id}
              type="button"
              aria-pressed={on}
              title={on ? `Showing ${folder.name}. Select again to show all folders.` : undefined}
              onClick={() => onSelect(on ? "" : folder._id)}
              className={chip(on)}
            >
              <span className="min-w-0 break-words">{folder.name}</span>
            </button>
          );
        })}
        {folders.length === 0 && <p className="m-0 self-center text-xs text-neutral-500">No folders yet.</p>}
      </div>
    );
  }

  return (
    <div id="wd-pazza-folder-filter" role="group" aria-labelledby={LABEL_ID}>
      <p id={LABEL_ID} className="m-0 mb-1.5 text-xs font-semibold tracking-wide text-neutral-600 uppercase">
        Filter by folder
      </p>
      {body}
    </div>
  );
}
