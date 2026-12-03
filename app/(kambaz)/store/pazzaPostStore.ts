import { create } from "zustand";
import * as client from "../courses/[cid]/pazza/client";
import type {
  FollowupNode,
  PazzaAnswer,
  PazzaFollowup,
  PazzaPost,
  PostDetail,
  PostListItem,
  PostUpdate,
} from "../courses/[cid]/pazza/client";
import { isApiError } from "../../lib/api";
import { useAccountStore } from "./accountStore";
import { usePazzaPostsStore } from "./pazzaPostsStore";
import { usePazzaStatsStore } from "./pazzaStatsStore";

export type { FollowupNode, PazzaAnswer, PazzaFollowup, PostDetail } from "../courses/[cid]/pazza/client";

// "loading": a fetch is in flight (post may still hold the last copy, which the
// viewer keeps showing). "ready": post is what the server last sent.
// "error": the last fetch failed; errorStatus 404 (or 400, a malformed id)
// means the post doesn't exist or wasn't posted to you.
export type PostStatus = "loading" | "ready" | "error";

export interface PostSlot {
  post: PostDetail | null;
  status: PostStatus;
  error: string | null;
  errorStatus: number | null; // 0: no response at all
  deleted: boolean; // you deleted it here (the viewer is on its way back to Q&A)
}

export const postKey = (cid: string, pid: string) => `${cid}/${pid}`;
export const isUnavailable = (slot: PostSlot | undefined) =>
  slot?.status === "error" && (slot.errorStatus === 404 || slot.errorStatus === 400);

// Open posts, kept per course and post id. Every change comes from a server
// response, never ahead of it. The writes throw the ApiError so the caller can
// show it next to whatever failed.
interface PazzaPostState {
  byPost: Record<string, PostSlot>;
  loadPost: (cid: string, pid: string) => Promise<void>;
  editPost: (cid: string, pid: string, changes: PostUpdate) => Promise<PazzaPost>;
  deletePost: (cid: string, pid: string) => Promise<void>;
  addAnswer: (cid: string, pid: string, content: string) => Promise<PazzaAnswer>;
  editAnswer: (cid: string, pid: string, aid: string, content: string) => Promise<PazzaAnswer>;
  deleteAnswer: (cid: string, pid: string, aid: string) => Promise<void>;
  addFollowup: (cid: string, pid: string, content: string, parent: string | null) => Promise<PazzaFollowup>;
  editFollowup: (cid: string, pid: string, fid: string, content: string) => Promise<PazzaFollowup>;
  deleteFollowup: (cid: string, pid: string, fid: string) => Promise<void>;
  toggleResolved: (cid: string, pid: string, fid: string) => Promise<PazzaFollowup>;
}

// After anything that can change Class at a glance: opening a post (read, and
// maybe a view), editing or deleting it, posting or deleting an answer.
// Follow-ups and answer edits don't change any count.
const recount = (cid: string) => usePazzaStatsStore.getState().invalidateStats(cid);
const recountAfter = async <T>(cid: string, write: Promise<T>) => {
  const result = await write;
  recount(cid);
  return result;
};

const EMPTY: PostSlot = { post: null, status: "loading", error: null, errorStatus: null, deleted: false };

// The row the sidebar shows for this post.
export const toListItem = (post: PostDetail): PostListItem => ({
  _id: post._id,
  type: post.type,
  postTo: post.postTo,
  summary: post.summary,
  authorName: post.authorName,
  folders: post.folders,
  viewCount: post.viewCount,
  answered: post.answered,
  isRead: post.isRead,
  createdAt: post.createdAt,
});

// Bumped by every fetch and every successful write. A fetch whose number is no
// longer current when it comes back is older than something already applied,
// so it's dropped.
const versions = new Map<string, number>();
let versionCount = 0;
const bump = (key: string) => {
  const version = ++versionCount;
  versions.set(key, version);
  return version;
};

// One fetch per post at a time; asking again while it runs (React's dev mode
// runs effects twice) waits for the same one instead of sending another.
const inFlight = new Map<string, Promise<void>>();

// --- Follow-up tree helpers (pure).
const mapTree = (nodes: FollowupNode[], fn: (node: FollowupNode) => FollowupNode): FollowupNode[] =>
  nodes.map((node) => fn({ ...node, replies: mapTree(node.replies, fn) }));

const removeFromTree = (nodes: FollowupNode[], id: string): FollowupNode[] =>
  nodes.filter((node) => node._id !== id).map((node) => ({ ...node, replies: removeFromTree(node.replies, id) }));

const insertIntoTree = (nodes: FollowupNode[], followup: PazzaFollowup): FollowupNode[] => {
  const node: FollowupNode = { ...followup, replies: [] };
  if (!followup.parent) return [...nodes, node];
  return mapTree(nodes, (n) => (n._id === followup.parent ? { ...n, replies: [...n.replies, node] } : n));
};

// Total follow-ups, replies included.
export const countFollowups = (nodes: FollowupNode[]): number =>
  nodes.reduce((sum, node) => sum + 1 + countFollowups(node.replies), 0);

export const usePazzaPostStore = create<PazzaPostState>((set, get) => {
  const patchSlot = (key: string, change: (slot: PostSlot) => Partial<PostSlot>) =>
    set((state) => {
      const slot = state.byPost[key] ?? EMPTY;
      return { byPost: { ...state.byPost, [key]: { ...slot, ...change(slot) } } };
    });

  // Applies a successful write to the open post (and its sidebar row).
  const applyWrite = (cid: string, pid: string, change: (post: PostDetail) => PostDetail) => {
    const key = postKey(cid, pid);
    bump(key); // a fetch still running started before this write: drop it
    const current = get().byPost[key]?.post;
    if (!current) return;
    const post = change(current);
    patchSlot(key, () => ({ post, status: "ready", error: null, errorStatus: null }));
    usePazzaPostsStore.getState().applyPost(cid, toListItem(post));
  };

  // A failed write: a 401 signs you out (unless the caller handles it); a 404
  // means the post (or the answer or follow-up) is gone, so refetch to show
  // what's left. Then rethrow for the caller.
  const writeFailed = (cid: string, pid: string, err: unknown, signOut = true): never => {
    if (isApiError(err, 401)) {
      if (signOut) useAccountStore.getState().clearSession();
    } else if (isApiError(err, 404)) void get().loadPost(cid, pid);
    throw err;
  };

  const write = async <T>(
    cid: string,
    pid: string,
    run: () => Promise<T>,
    apply: (result: T, post: PostDetail) => PostDetail,
    signOut = true
  ) => {
    let result: T;
    try {
      result = await run();
    } catch (err) {
      return writeFailed(cid, pid, err, signOut);
    }
    applyWrite(cid, pid, (post) => apply(result, post));
    return result;
  };

  return {
    byPost: {},

    loadPost: (cid, pid) => {
      const key = postKey(cid, pid);
      const running = inFlight.get(key);
      if (running) return running;

      const version = bump(key);
      patchSlot(key, () => ({ status: "loading", error: null, errorStatus: null, deleted: false }));
      const load = (async () => {
        try {
          const post = await client.fetchPost(cid, pid);
          if (versions.get(key) !== version) return;
          patchSlot(key, () => ({ post, status: "ready" }));
          // Opening it counts the view and marks it read: show that in the sidebar.
          usePazzaPostsStore.getState().applyPost(cid, toListItem(post));
          recount(cid);
        } catch (err) {
          if (versions.get(key) !== version) return;
          if (isApiError(err, 401)) useAccountStore.getState().clearSession(); // the shell sends them to sign in
          const status = isApiError(err) ? err.status : 0;
          patchSlot(key, () => ({
            status: "error",
            error: err instanceof Error ? err.message : "Couldn't load this post",
            errorStatus: status,
          }));
          // Gone, or not posted to you: it shouldn't be in the sidebar either.
          if (status === 404) {
            usePazzaPostsStore.getState().dropPost(cid, pid);
            recount(cid);
          }
        } finally {
          inFlight.delete(key);
        }
      })();
      inFlight.set(key, load);
      return load;
    },

    // The response has the post fields only; answers and follow-ups stay as they
    // are. A 401 doesn't sign you out here: the edit form keeps your text and
    // asks you to sign in again in another tab, like New Post.
    editPost: (cid, pid, changes) =>
      recountAfter(
        cid,
        write(cid, pid, () => client.updatePost(cid, pid, changes), (updated, post) => ({ ...post, ...updated }), false)
      ),

    deletePost: async (cid, pid) => {
      const key = postKey(cid, pid);
      try {
        await client.deletePost(cid, pid);
      } catch (err) {
        return writeFailed(cid, pid, err);
      }
      bump(key);
      patchSlot(key, () => ({ deleted: true }));
      usePazzaPostsStore.getState().dropPost(cid, pid);
      recount(cid);
    },

    addAnswer: (cid, pid, content) =>
      recountAfter(
        cid,
        write(cid, pid, () => client.createAnswer(cid, pid, content), (answer, post) => ({
          ...post,
          answered: true,
          answers: [...post.answers, answer],
        }))
      ),

    editAnswer: (cid, pid, aid, content) =>
      write(cid, pid, () => client.updateAnswer(cid, pid, aid, content), (answer, post) => ({
        ...post,
        answers: post.answers.map((a) => (a._id === answer._id ? answer : a)),
      })),

    deleteAnswer: (cid, pid, aid) =>
      recountAfter(
        cid,
        write(cid, pid, () => client.deleteAnswer(cid, pid, aid), (_, post) => {
          const answers = post.answers.filter((a) => a._id !== aid);
          return { ...post, answers, answered: answers.length > 0 };
        })
      ),

    addFollowup: (cid, pid, content, parent) =>
      write(cid, pid, () => client.createFollowup(cid, pid, content, parent), (followup, post) => ({
        ...post,
        followups: insertIntoTree(post.followups, followup),
      })),

    editFollowup: (cid, pid, fid, content) =>
      write(cid, pid, () => client.updateFollowup(cid, pid, fid, content), (followup, post) => ({
        ...post,
        followups: mapTree(post.followups, (n) => (n._id === fid ? { ...followup, replies: n.replies } : n)),
      })),

    deleteFollowup: (cid, pid, fid) =>
      write(cid, pid, () => client.deleteFollowup(cid, pid, fid), (_, post) => ({
        ...post,
        followups: removeFromTree(post.followups, fid),
      })),

    toggleResolved: (cid, pid, fid) =>
      write(cid, pid, () => client.toggleFollowupResolved(cid, pid, fid), (followup, post) => ({
        ...post,
        followups: mapTree(post.followups, (n) => (n._id === fid ? { ...n, resolved: followup.resolved } : n)),
      })),
  };
});
