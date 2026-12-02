import { create } from "zustand";
import * as client from "../courses/[cid]/pazza/client";
import type { PostListFilter, PostListItem } from "../courses/[cid]/pazza/client";
import { isApiError } from "../../lib/api";
import { useAccountStore } from "./accountStore";

export type { PostListFilter, PostListItem } from "../courses/[cid]/pazza/client";

// "loading": a fetch is in flight (posts may still hold the previous list, which
// the sidebar shows dimmed). "ready": posts is what the server last sent.
// "error": the last fetch failed.
export type PostsStatus = "loading" | "ready" | "error";

export interface CoursePosts {
  posts: PostListItem[] | null; // null until a fetch for this course succeeds
  filter: PostListFilter | null; // what `posts` was fetched for
  status: PostsStatus;
  error: string | null;
  // Every post seen in a list response, by id, so an open post stays known
  // while a filter hides it from the list. Replaced by each unfiltered list,
  // which holds every post this user may see.
  known: Record<string, PostListItem>;
}

// Post lists are kept per course id. Every change comes from a server response.
interface PazzaPostsState {
  byCourse: Record<string, CoursePosts>;
  loadPosts: (cid: string, filter: PostListFilter) => Promise<void>;
}

const EMPTY: CoursePosts = { posts: null, filter: null, status: "loading", error: null, known: {} };

// Only the newest fetch per course may write its result; a slower, older one is dropped.
const latestLoad = new Map<string, number>();
let loadCount = 0;

export const isFiltered = (filter: PostListFilter | null) => !!filter && (filter.folder !== "" || filter.q !== "");

export const usePazzaPostsStore = create<PazzaPostsState>((set) => {
  const patchCourse = (cid: string, change: (slot: CoursePosts) => Partial<CoursePosts>) =>
    set((state) => {
      const slot = state.byCourse[cid] ?? EMPTY;
      return { byCourse: { ...state.byCourse, [cid]: { ...slot, ...change(slot) } } };
    });

  return {
    byCourse: {},

    loadPosts: async (cid, filter) => {
      const ticket = ++loadCount;
      latestLoad.set(cid, ticket);
      patchCourse(cid, () => ({ status: "loading", error: null }));
      try {
        const posts = await client.listPosts(cid, filter);
        if (latestLoad.get(cid) !== ticket) return;
        const byId = Object.fromEntries(posts.map((p) => [p._id, p]));
        patchCourse(cid, (slot) => ({
          posts,
          filter,
          status: "ready",
          known: isFiltered(filter) ? { ...slot.known, ...byId } : byId,
        }));
      } catch (err) {
        if (latestLoad.get(cid) !== ticket) return;
        if (isApiError(err, 401)) useAccountStore.getState().clearSession(); // the shell sends them to sign in
        patchCourse(cid, () => ({
          status: "error",
          error: err instanceof Error ? err.message : "Couldn't load posts",
        }));
      }
    },
  };
});
