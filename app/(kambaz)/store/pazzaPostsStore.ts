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

// Post lists are kept per course id. Every change comes from a server response:
// a list fetch, or another response about one post (opening, editing or
// deleting it, or answering it).
interface PazzaPostsState {
  byCourse: Record<string, CoursePosts>;
  loadPosts: (cid: string, filter: PostListFilter) => Promise<void>;
  // The server just sent this post (e.g. the viewer opened it): update its row.
  // Never adds a row; which posts a list holds is up to the list fetch.
  applyPost: (cid: string, post: PostListItem) => void;
  // The server just deleted this post.
  dropPost: (cid: string, pid: string) => void;
}

const EMPTY: CoursePosts = { posts: null, filter: null, status: "loading", error: null, known: {} };

// Only the newest fetch per course may write its result; a slower, older one is dropped.
const latestLoad = new Map<string, number>();
let loadCount = 0;

// What applyPost and dropPost learned, per course and post. A list fetch that
// was already running can't know about it (the server may have answered it
// first), so it's laid over that fetch's result. Once a fetch that started
// later comes back, the server's list already includes it and it's forgotten.
type Patch = { seq: number; post: PostListItem | null }; // null: deleted
const patches = new Map<string, Map<string, Patch>>();
let patchCount = 0;

function overlay(cid: string, posts: PostListItem[], startedAt: number) {
  const course = patches.get(cid);
  if (!course) return posts;
  const result = posts.flatMap((p) => {
    const patch = course.get(p._id);
    if (!patch || patch.seq <= startedAt) return [p];
    return patch.post ? [{ ...p, ...patch.post }] : [];
  });
  for (const [pid, patch] of course) if (patch.seq <= startedAt) course.delete(pid);
  return result;
}

function remember(cid: string, pid: string, post: PostListItem | null) {
  const course = patches.get(cid) ?? new Map<string, Patch>();
  patches.set(cid, course);
  course.set(pid, { seq: ++patchCount, post });
}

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
      const startedAt = patchCount;
      latestLoad.set(cid, ticket);
      patchCourse(cid, () => ({ status: "loading", error: null }));
      try {
        const response = await client.listPosts(cid, filter);
        if (latestLoad.get(cid) !== ticket) return;
        const posts = overlay(cid, response, startedAt);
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

    applyPost: (cid, post) => {
      remember(cid, post._id, post);
      patchCourse(cid, (slot) => ({
        posts: slot.posts?.map((p) => (p._id === post._id ? { ...p, ...post } : p)) ?? null,
        known: { ...slot.known, [post._id]: { ...slot.known[post._id], ...post } },
      }));
    },

    dropPost: (cid, pid) => {
      remember(cid, pid, null);
      patchCourse(cid, (slot) => {
        const known = { ...slot.known };
        delete known[pid];
        return { posts: slot.posts?.filter((p) => p._id !== pid) ?? null, known };
      });
    },
  };
});
