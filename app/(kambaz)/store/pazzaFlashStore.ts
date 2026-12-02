import { create } from "zustand";

// A one-time message to show on the next Pazza page, e.g. "Your post was
// published." after leaving the New Post screen. Lives in memory only, so a
// refresh doesn't show it again.
interface PazzaFlashState {
  message: string | null;
  show: (message: string) => void;
  clear: () => void;
}

export const usePazzaFlashStore = create<PazzaFlashState>((set) => ({
  message: null,
  show: (message) => set({ message }),
  clear: () => set({ message: null }),
}));
