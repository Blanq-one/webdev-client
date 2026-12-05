"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { FaPenToSquare } from "react-icons/fa6";
import { LuPanelLeftClose, LuPanelLeftOpen, LuPanelTopClose, LuPanelTopOpen } from "react-icons/lu";
import { usePazzaFoldersStore } from "../../../../store/pazzaFoldersStore";
import { usePazzaPostsStore } from "../../../../store/pazzaPostsStore";
import { iconButton, primaryButton, primaryIconButton } from "../ui";
import FolderFilter from "./FolderFilter";
import PostList from "./PostList";
import SearchBox from "./SearchBox";
import { useListParams } from "./useListParams";

const BODY_ID = "wd-pazza-sidebar-body";

export default function PostSidebar({
  cid,
  collapsed,
  onToggle,
}: {
  cid: string;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const params = useParams<{ pid?: string }>();
  const selectedId = typeof params.pid === "string" ? params.pid : null;
  const { folder: urlFolder, q, filtered, postHref, setFilter } = useListParams(cid);
  const newPostHref = `/courses/${cid}/pazza/new`;

  const foldersSlot = usePazzaFoldersStore((state) => state.byCourse[cid]);
  const loadFolders = usePazzaFoldersStore((state) => state.loadFolders);
  const postsSlot = usePazzaPostsStore((state) => state.byCourse[cid]);
  const loadPosts = usePazzaPostsStore((state) => state.loadPosts);

  // Folders: fetch only if this course's aren't loaded (or loading) already.
  useEffect(() => {
    const current = usePazzaFoldersStore.getState().byCourse[cid];
    if (!current?.folders && current?.status !== "loading") void loadFolders(cid);
  }, [cid, loadFolders]);

  const folders = foldersSlot?.folders ?? null;
  const names = useMemo(() => new Map((folders ?? []).map((f) => [f._id, f.name])), [folders]);

  // The folder to filter by. A URL folder that no longer exists falls back to
  // All; null means we're still loading folders to find out. If folders can't
  // load at all, the server gets the URL's folder and decides.
  let folder: string | null = urlFolder;
  if (urlFolder && folders) folder = names.has(urlFolder) ? urlFolder : "";
  else if (urlFolder && foldersSlot?.status !== "error") folder = null;
  const droppedFolder = urlFolder !== "" && folder === "";

  useEffect(() => {
    if (droppedFolder) setFilter({ folder: "" }, "replace");
  }, [droppedFolder, setFilter]);

  // On page load, and whenever the folder or search changes. The effect only
  // re-runs for a different value, so an unchanged search sends nothing.
  useEffect(() => {
    if (folder !== null) void loadPosts(cid, { folder, q });
  }, [cid, folder, q, loadPosts]);

  const commitSearch = useCallback((next: string) => setFilter({ q: next }, "replace"), [setFilter]);
  const selectFolder = useCallback((next: string) => setFilter({ folder: next }, "push"), [setFilter]);
  const clearFilters = useCallback(() => setFilter({ folder: "", q: "" }, "push"), [setFilter]);
  const retry = () => {
    if (folder !== null) void loadPosts(cid, { folder, q });
  };

  return (
    <aside
      id="wd-pazza-sidebar"
      aria-label="Posts"
      className={
        "flex shrink-0 flex-col rounded border border-solid border-neutral-200 bg-white lg:sticky lg:top-[calc(var(--wd-pazza-nav-h,4rem)+0.75rem)] lg:max-h-[calc(100dvh-var(--wd-pazza-nav-h,4rem)-1.5rem)] " +
        (collapsed ? "w-full p-2 lg:w-16" : "w-full lg:w-80")
      }
    >
      <div className={collapsed ? "flex items-center gap-2 lg:flex-col" : "flex items-center gap-2 p-3 pb-2"}>
        <button
          type="button"
          id="wd-pazza-sidebar-toggle"
          aria-expanded={!collapsed}
          aria-controls={BODY_ID}
          aria-label="Post list"
          title={collapsed ? "Show the post list" : "Hide the post list"}
          onClick={onToggle}
          className={iconButton}
        >
          {collapsed ? (
            <>
              <LuPanelLeftOpen aria-hidden className="hidden text-lg lg:block" />
              <LuPanelTopOpen aria-hidden className="text-lg lg:hidden" />
            </>
          ) : (
            <>
              <LuPanelLeftClose aria-hidden className="hidden text-lg lg:block" />
              <LuPanelTopClose aria-hidden className="text-lg lg:hidden" />
            </>
          )}
        </button>
        <Link
          href={newPostHref}
          id="wd-pazza-new-post-btn"
          aria-label={collapsed ? "New Post" : undefined}
          title={collapsed ? "New Post" : undefined}
          className={collapsed ? primaryIconButton : `${primaryButton} flex-1`}
        >
          <FaPenToSquare aria-hidden />
          {!collapsed && "New Post"}
        </Link>
      </div>

      {/* Kept mounted while collapsed so the search box keeps what you typed. */}
      <div id={BODY_ID} hidden={collapsed} className={collapsed ? "hidden" : "flex min-h-0 flex-1 flex-col"}>
        <div className="flex flex-col gap-3 border-0 border-b border-solid border-neutral-200 px-3 pb-3">
          <SearchBox value={q} onCommit={commitSearch} />
          <FolderFilter
            folders={folders}
            status={foldersSlot?.status}
            error={foldersSlot?.error ?? null}
            active={folder ?? urlFolder}
            onSelect={selectFolder}
            onRetry={() => void loadFolders(cid)}
          />
        </div>
        {/* Scrolls on its own only on wide screens, where the sidebar is capped
            to the window height; stacked on narrow screens, the page scrolls. */}
        <div id="wd-pazza-post-scroll" className="pb-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <PostList
            slot={postsSlot}
            waiting={folder === null}
            filtered={filtered}
            selectedId={selectedId}
            newPostHref={newPostHref}
            postHref={postHref}
            folderName={(fid) => names.get(fid)}
            onRetry={retry}
            onClearFilters={clearFilters}
          />
        </div>
      </div>
    </aside>
  );
}
