"use client";
import { useCallback, useState } from "react";

// Text for a polite live region that's always on the page (an sr-only
// role="status"), so "Answer posted." and the like get read out. A repeated
// message gets a trailing no-break space toggled on or off, so it still counts
// as a change and is read again.
export function useAnnouncer() {
  const [state, setState] = useState({ text: "", n: 0 });
  const announce = useCallback((text: string) => setState((s) => ({ text, n: s.n + 1 })), []);
  return { announcement: state.text + (state.n % 2 ? " " : ""), announce };
}
