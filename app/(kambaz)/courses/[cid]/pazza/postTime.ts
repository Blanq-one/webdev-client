import { daysAgo } from "./groupPostsByDate";

// Post times in the user's local time zone. Pure: pass `now` in.
const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const monthDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const monthDayYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const full = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

// Short time for a list row: "just now", "12 min ago", "3:45 PM" (earlier
// today), "Yesterday", "Mon" (2–6 days ago), "Nov 16", or "Nov 16, 2025".
export function formatListTime(iso: string, now: number) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const nowDate = new Date(now);
  const ago = daysAgo(date, nowDate);
  if (ago <= 0) {
    const minutes = Math.floor((now - date.getTime()) / 60_000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    return clock.format(date);
  }
  if (ago === 1) return "Yesterday";
  if (ago < 7) return weekday.format(date);
  return (date.getFullYear() === nowDate.getFullYear() ? monthDay : monthDayYear).format(date);
}

// "Nov 16, 2026, 3:45 PM", for tooltips and the post header.
export function formatFullTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : full.format(date);
}
