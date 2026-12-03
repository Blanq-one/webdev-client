"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import type { PostListFilter } from "../client";

export const MAX_SEARCH_LENGTH = 200; // the server ignores anything past this

export function toQueryString({ folder, q }: PostListFilter) {
  const params = new URLSearchParams();
  if (folder) params.set("folder", folder);
  if (q) params.set("q", q);
  const query = params.toString();
  return query ? `?${query}` : "";
}

// The list's search and folder filter live in the URL (?folder=<id>&q=<text>),
// so a reload shows the same list and moving between a post and the list keeps them.
export function useListParams(cid: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const folder = (searchParams.get("folder") ?? "").trim();
  const q = (searchParams.get("q") ?? "").trim().slice(0, MAX_SEARCH_LENGTH);
  const query = toQueryString({ folder, q });
  const base = `/courses/${cid}/pazza`;

  // The filter last asked for. A navigation takes a moment to reach the URL, so
  // a folder click right after typing builds on the search just sent, not the
  // one the URL still shows.
  const requested = useRef<PostListFilter>({ folder, q });
  useEffect(() => {
    requested.current = { folder, q };
  }, [folder, q]);

  // Changes the filter on the current page (the Q&A home or an open post).
  // "replace" for typing, so every search doesn't add a history entry.
  const setFilter = useCallback(
    (change: Partial<PostListFilter>, how: "push" | "replace") => {
      const next = { ...requested.current, ...change };
      requested.current = next;
      router[how](`${pathname}${toQueryString(next)}`, { scroll: false });
    },
    [pathname, router]
  );

  return {
    folder,
    q,
    filtered: folder !== "" || q !== "",
    homeHref: `${base}${query}`,
    postHref: (pid: string) => `${base}/posts/${encodeURIComponent(pid)}${query}`,
    editHref: (pid: string) => `${base}/posts/${encodeURIComponent(pid)}/edit${query}`,
    setFilter,
  };
}
