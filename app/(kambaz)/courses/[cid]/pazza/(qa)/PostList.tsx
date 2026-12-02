"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaChevronRight } from "react-icons/fa6";
import { isFiltered, type CoursePosts } from "../../../../store/pazzaPostsStore";
import { groupPostsByDate, isOpenByDefault } from "../groupPostsByDate";
import { linkClass, secondaryButton } from "../ui";
import PostRow from "./PostRow";

// Re-reads the clock every minute so "5 min ago" and the day groups move on.
function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const countText = (n: number, filtered: boolean) =>
  n === 0 ? (filtered ? "No matching posts" : "No posts") : `${n} ${n === 1 ? "post" : "posts"}${filtered ? " found" : ""}`;

export default function PostList({
  slot,
  waiting,
  filtered,
  selectedId,
  newPostHref,
  postHref,
  folderName,
  onRetry,
  onClearFilters,
}: {
  slot: CoursePosts | undefined;
  waiting: boolean; // can't fetch yet (checking that the URL's folder still exists)
  filtered: boolean; // the URL has a search or folder filter
  selectedId: string | null;
  newPostHref: string;
  postHref: (pid: string) => string;
  folderName: (fid: string) => string | undefined;
  onRetry: () => void;
  onClearFilters: () => void;
}) {
  const now = useNow();
  const posts = slot?.posts ?? null;
  const shownQ = slot?.filter?.q ?? "";
  const searching = shownQ !== "";
  const groups = useMemo(() => (posts ? groupPostsByDate(posts, new Date(now)) : []), [posts, now]);

  // Groups the user opened or closed. Cleared when the search changes, so a
  // new search opens every group again.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [toggledFor, setToggledFor] = useState(shownQ);
  if (shownQ !== toggledFor) {
    setToggledFor(shownQ);
    setToggled({});
  }

  const refreshing = waiting || slot?.status === "loading";
  let status = "";
  let body;

  if (slot?.status === "error") {
    body = (
      <div role="alert" className="m-2 rounded border border-solid border-red-200 bg-red-50 p-3 text-sm text-red-800">
        <p className="m-0 mb-2">
          <strong>Couldn&apos;t load posts.</strong> {slot.error}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" id="wd-pazza-posts-retry" className={secondaryButton} onClick={onRetry}>
            Try again
          </button>
          {filtered && (
            <button type="button" className={secondaryButton} onClick={onClearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>
    );
  } else if (!posts) {
    status = "Loading posts…";
    body = (
      <ul aria-hidden className="m-0 list-none p-0">
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} className="border-0 border-b border-solid border-neutral-100 px-3 py-3">
            <span className="block h-4 w-4/5 animate-pulse rounded bg-neutral-200" />
            <span className="mt-2 block h-3 w-1/2 animate-pulse rounded bg-neutral-100" />
          </li>
        ))}
      </ul>
    );
  } else if (posts.length === 0) {
    status = refreshing ? "" : countText(0, isFiltered(slot?.filter ?? null));
    body = isFiltered(slot?.filter ?? null) ? (
      <div id="wd-pazza-posts-no-results" className="px-3 py-6 text-center text-sm text-neutral-600">
        <p className="m-0 mb-3">No posts match your search or folder.</p>
        <button type="button" id="wd-pazza-clear-filters" className={secondaryButton} onClick={onClearFilters}>
          Clear filters
        </button>
      </div>
    ) : (
      <div id="wd-pazza-posts-empty" className="px-3 py-6 text-center text-sm text-neutral-600">
        <p className="m-0 mb-2">No posts yet. Be the first to ask a question.</p>
        <Link href={newPostHref} className={linkClass}>
          New Post
        </Link>
      </div>
    );
  } else {
    status = refreshing ? "" : countText(posts.length, isFiltered(slot?.filter ?? null));
    body = groups.map((group) => {
      const open = toggled[group.key] ?? isOpenByDefault(group, { selectedId, searching });
      const headId = `wd-pazza-group-${group.key}`;
      const listId = `${headId}-posts`;
      const n = group.posts.length;
      return (
        <section key={group.key} aria-labelledby={headId}>
          <h3 className="m-0 border-0 border-b border-solid border-neutral-100 bg-white lg:sticky lg:top-0 lg:z-10">
            <button
              type="button"
              id={headId}
              aria-expanded={open}
              aria-controls={listId}
              onClick={() => setToggled((t) => ({ ...t, [group.key]: !open }))}
              className="flex min-h-10 w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3 text-left text-xs font-semibold tracking-wide text-neutral-700 uppercase hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-600"
            >
              <FaChevronRight aria-hidden className={"shrink-0 transition-transform " + (open ? "rotate-90" : "")} />
              <span className="min-w-0 flex-1">{group.label}</span>
              <span className="font-normal text-neutral-500">
                {n}
                <span className="sr-only">{n === 1 ? " post" : " posts"}</span>
              </span>
            </button>
          </h3>
          <ul id={listId} hidden={!open} className="m-0 list-none p-0">
            {group.posts.map((post) => (
              <PostRow
                key={post._id}
                post={post}
                href={postHref(post._id)}
                selected={post._id === selectedId}
                folderNames={post.folders.map(folderName).filter((name): name is string => !!name)}
                now={now}
              />
            ))}
          </ul>
        </section>
      );
    });
  }

  return (
    <>
      <p
        id="wd-pazza-posts-count"
        role="status"
        className="m-0 min-h-5 px-3 pt-2 pb-1 text-xs text-neutral-500"
      >
        {status}
      </p>
      <div
        id="wd-pazza-post-list"
        aria-busy={refreshing || undefined}
        className={"transition-opacity " + (refreshing && posts ? "opacity-50" : "")}
      >
        {body}
      </div>
    </>
  );
}
