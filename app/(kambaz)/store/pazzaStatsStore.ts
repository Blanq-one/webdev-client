import { create } from "zustand";
import * as client from "../courses/[cid]/pazza/client";
import type { PazzaStats } from "../courses/[cid]/pazza/client";
import { isApiError } from "../../lib/api";
import { useAccountStore } from "./accountStore";

export type { PazzaStats } from "../courses/[cid]/pazza/client";

// "loading": a fetch is in flight (stats may still hold the last numbers, which
// the panel shows dimmed). "ready": stats is what the server last sent.
// "error": the last fetch failed.
export type StatsStatus = "loading" | "ready" | "error";

export interface CourseStats {
  stats: PazzaStats | null; // null until a fetch for this course succeeds
  userId: string | null; // whose numbers they are (counts depend on who's asking)
  status: StatsStatus;
  error: string | null;
}

// Class at a glance numbers, per course id. Every change comes from a server
// response. One request per course at a time; anything that changes the counts
// while one runs gets one more fetch after it, not one each.
interface PazzaStatsState {
  byCourse: Record<string, CourseStats>;
  // Fetch now (the shell's access check, Try again). While one is running this
  // waits for it. Rejects with the ApiError, which is also kept in the store.
  loadStats: (cid: string) => Promise<PazzaStats>;
  // The panel is on screen: fetch unless the numbers are already current.
  // Returns the function to call when it goes away.
  watchStats: (cid: string) => () => void;
  // Something may have changed the counts (a post published, edited, deleted
  // or opened; an answer posted or deleted). Refetches only while the panel is
  // showing; otherwise the panel fetches when it next appears.
  invalidateStats: (cid: string) => void;
}

const EMPTY: CourseStats = { stats: null, userId: null, status: "loading", error: null };

// Numbered changes per course, and the change the stored numbers already include.
const changes = new Map<string, number>();
const includes = new Map<string, number>();
const isStale = (cid: string) => (changes.get(cid) ?? 0) !== (includes.get(cid) ?? -1);

const inFlight = new Map<string, Promise<PazzaStats>>();
const watchers = new Map<string, number>();
const receivedAt = new Map<string, number>();
const FRESH_MS = 2000; // e.g. the shell's check finishing just before the panel mounts

// Only the newest fetch per course may write its result.
const latestLoad = new Map<string, number>();
let loadCount = 0;

const ignore = () => {}; // errors are kept in the store; nothing else to do

export const usePazzaStatsStore = create<PazzaStatsState>((set, get) => {
  const patchCourse = (cid: string, patch: Partial<CourseStats>) =>
    set((state) => ({ byCourse: { ...state.byCourse, [cid]: { ...(state.byCourse[cid] ?? EMPTY), ...patch } } }));

  const watched = (cid: string) => (watchers.get(cid) ?? 0) > 0;
  const currentUserId = () => useAccountStore.getState().currentUser?._id ?? null;

  return {
    byCourse: {},

    loadStats: (cid) => {
      const running = inFlight.get(cid);
      if (running) return running;

      const ticket = ++loadCount;
      latestLoad.set(cid, ticket);
      const change = changes.get(cid) ?? 0;
      const userId = currentUserId();
      patchCourse(cid, { status: "loading", error: null });

      const load = client.getStats(cid).then(
        (stats) => {
          inFlight.delete(cid);
          if (latestLoad.get(cid) === ticket) {
            includes.set(cid, change);
            receivedAt.set(cid, Date.now());
            patchCourse(cid, { stats, userId, status: "ready" });
          }
          // Counts changed while this was on its way and they're on screen: once more.
          if (isStale(cid) && watched(cid)) get().loadStats(cid).catch(ignore);
          return stats;
        },
        (err: unknown) => {
          inFlight.delete(cid);
          if (latestLoad.get(cid) === ticket) {
            if (isApiError(err, 401)) useAccountStore.getState().clearSession(); // the shell sends them to sign in
            patchCourse(cid, { status: "error", error: err instanceof Error ? err.message : "Couldn't load the stats" });
          }
          throw err;
        }
      );
      inFlight.set(cid, load);
      return load;
    },

    watchStats: (cid) => {
      watchers.set(cid, (watchers.get(cid) ?? 0) + 1);
      const slot = get().byCourse[cid];
      const fresh =
        slot?.status === "ready" &&
        slot.userId === currentUserId() &&
        !isStale(cid) &&
        Date.now() - (receivedAt.get(cid) ?? 0) < FRESH_MS;
      // A fetch in flight already refetches when it lands if something changed.
      if (!inFlight.has(cid) && !fresh) get().loadStats(cid).catch(ignore);
      return () => watchers.set(cid, (watchers.get(cid) ?? 1) - 1);
    },

    invalidateStats: (cid) => {
      changes.set(cid, (changes.get(cid) ?? 0) + 1);
      if (watched(cid) && !inFlight.has(cid)) get().loadStats(cid).catch(ignore);
    },
  };
});
