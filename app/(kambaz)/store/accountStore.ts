import { create } from "zustand";
import * as client from "../account/client";
import type { SignupInput, User } from "../account/client";
import { isApiError } from "../../lib/api";

export type { User } from "../account/client";

// "unknown": haven't asked the server yet. "loading": /profile in flight.
// "ready": we know whether someone is signed in (currentUser may be null).
export type SessionStatus = "unknown" | "loading" | "ready";

interface AccountState {
  currentUser: User | null;
  status: SessionStatus;
  restoreSession: () => Promise<void>;
  signin: (username: string, password: string) => Promise<User>;
  signup: (input: SignupInput) => Promise<User>;
  signout: () => Promise<void>;
  // For when the server says the session is gone (a 401 from any API call).
  clearSession: () => void;
}

export const useAccountStore = create<AccountState>((set, get) => ({
  currentUser: null,
  status: "unknown",

  restoreSession: async () => {
    if (get().status !== "unknown") return; // once per page load
    set({ status: "loading" });
    try {
      const user = await client.fetchProfile();
      set({ currentUser: user, status: "ready" });
    } catch (err) {
      // 401 just means nobody is signed in. Anything else (server down) is
      // also treated as signed out; signing in will surface the real error.
      if (!isApiError(err, 401)) console.warn("Could not restore session:", err);
      set({ currentUser: null, status: "ready" });
    }
  },

  signin: async (username, password) => {
    const user = await client.signin(username, password);
    set({ currentUser: user, status: "ready" });
    return user;
  },

  signup: async (input) => {
    const user = await client.signup(input);
    set({ currentUser: user, status: "ready" });
    return user;
  },

  signout: async () => {
    try {
      await client.signout();
    } finally {
      set({ currentUser: null, status: "ready" });
    }
  },

  clearSession: () => set({ currentUser: null, status: "ready" }),
}));
