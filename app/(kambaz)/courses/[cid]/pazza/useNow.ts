"use client";
import { useEffect, useState } from "react";

// Re-reads the clock every minute so "5 min ago" and the day groups move on.
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
