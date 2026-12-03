"use client";
import { useCallback, useRef, useState } from "react";

// One write at a time for a section of the post (its answers, or its
// follow-up discussion). busy names the write in flight, so its own button can
// say "Saving…" while every other write button in the section is disabled.
export function useSectionWrite() {
  const [busy, setBusy] = useState<string | null>(null);
  const running = useRef(false);

  // Runs the write unless another is in flight (then returns false). Throws
  // the write's error so the caller can show it next to what failed.
  const run = useCallback(async (key: string, write: () => Promise<unknown>) => {
    if (running.current) return false;
    running.current = true;
    setBusy(key);
    try {
      await write();
      return true;
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, []);

  return { busy, run };
}

export type SectionWrite = ReturnType<typeof useSectionWrite>;
