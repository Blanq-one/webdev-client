import { create } from "zustand";
import * as client from "../courses/[cid]/pazza/client";
import type { PazzaFolder } from "../courses/[cid]/pazza/client";
import { isApiError } from "../../lib/api";
import { useAccountStore } from "./accountStore";

export type { PazzaFolder } from "../courses/[cid]/pazza/client";

// "loading": a fetch is in flight (folders may still hold the last list).
// "ready": folders is what the server last sent. "error": the last fetch failed.
export type FoldersStatus = "loading" | "ready" | "error";

export interface CourseFolders {
  folders: PazzaFolder[] | null; // null until a fetch for this course succeeds
  status: FoldersStatus;
  error: string | null;
}

// Folders are kept per course id, so one course's list never shows up in another.
// Shared by Manage Folders and (later) the Q&A page. Every change to a list is
// applied from a server response, never ahead of it.
interface PazzaFoldersState {
  byCourse: Record<string, CourseFolders>;
  loadFolders: (cid: string) => Promise<void>;
  // These throw the ApiError so the caller can show it inline.
  addFolder: (cid: string, name: string) => Promise<PazzaFolder>;
  renameFolder: (cid: string, fid: string, name: string) => Promise<PazzaFolder>;
  deleteFolder: (cid: string, fid: string) => Promise<void>;
}

const EMPTY: CourseFolders = { folders: null, status: "loading", error: null };

// Only the newest fetch per course may write its result; a slower, older one is dropped.
const latestLoad = new Map<string, number>();
let loadCount = 0;

// A 401 from any folder call means the server session is gone.
function noteSessionLoss(err: unknown) {
  if (isApiError(err, 401)) useAccountStore.getState().clearSession();
}

export const usePazzaFoldersStore = create<PazzaFoldersState>((set) => {
  const patchCourse = (cid: string, changes: Partial<CourseFolders>) =>
    set((state) => ({
      byCourse: { ...state.byCourse, [cid]: { ...(state.byCourse[cid] ?? EMPTY), ...changes } },
    }));

  // Changes a course's loaded list; does nothing if it hasn't been loaded.
  const updateList = (cid: string, change: (folders: PazzaFolder[]) => PazzaFolder[]) =>
    set((state) => {
      const slot = state.byCourse[cid];
      if (!slot?.folders) return state;
      return { byCourse: { ...state.byCourse, [cid]: { ...slot, folders: change(slot.folders) } } };
    });

  const writeFailed = (cid: string, fid: string | null, err: unknown): never => {
    noteSessionLoss(err);
    // 404 on a folder route: the server says it no longer exists, so drop it.
    if (fid && isApiError(err, 404)) updateList(cid, (folders) => folders.filter((f) => f._id !== fid));
    throw err;
  };

  return {
    byCourse: {},

    loadFolders: async (cid) => {
      const ticket = ++loadCount;
      latestLoad.set(cid, ticket);
      patchCourse(cid, { status: "loading", error: null });
      try {
        const folders = await client.fetchFolders(cid);
        if (latestLoad.get(cid) === ticket) patchCourse(cid, { folders, status: "ready" });
      } catch (err) {
        if (latestLoad.get(cid) !== ticket) return;
        noteSessionLoss(err);
        patchCourse(cid, {
          folders: null,
          status: "error",
          error: err instanceof Error ? err.message : "Couldn't load folders",
        });
      }
    },

    addFolder: async (cid, name) => {
      try {
        const folder = await client.createFolder(cid, name);
        updateList(cid, (folders) => [...folders.filter((f) => f._id !== folder._id), folder]);
        return folder;
      } catch (err) {
        return writeFailed(cid, null, err);
      }
    },

    renameFolder: async (cid, fid, name) => {
      try {
        const folder = await client.renameFolder(cid, fid, name);
        updateList(cid, (folders) => folders.map((f) => (f._id === folder._id ? folder : f)));
        return folder;
      } catch (err) {
        return writeFailed(cid, fid, err);
      }
    },

    deleteFolder: async (cid, fid) => {
      try {
        await client.deleteFolder(cid, fid);
        updateList(cid, (folders) => folders.filter((f) => f._id !== fid));
      } catch (err) {
        writeFailed(cid, fid, err);
      }
    },
  };
});
