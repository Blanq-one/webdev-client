import { create } from "zustand";

// A one-time message for the page you're going to next, e.g. "Your post was
// published." after New Post, or "Post deleted." after deleting one. path is
// that page's pathname (no query). Lives in memory only, so a refresh doesn't
// show it again.
export interface Flash {
  id: number;
  message: string;
  path: string;
}

interface PazzaFlashState {
  flash: Flash | null;
  show: (message: string, path: string) => void;
  clear: (id: number) => void; // only if it's still that message
}

let flashCount = 0;

export const usePazzaFlashStore = create<PazzaFlashState>((set) => ({
  flash: null,
  show: (message, path) => set({ flash: { id: ++flashCount, message, path } }),
  clear: (id) => set((state) => (state.flash?.id === id ? { flash: null } : state)),
}));
