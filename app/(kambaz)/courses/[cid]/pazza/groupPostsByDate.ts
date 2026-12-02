// Groups posts by how many calendar days ago they were posted, in the user's
// local time zone. Pure (no imports, no clock): pass `now` in.
//
//   Today       0 days ago (or a little in the future, for clock skew)
//   Yesterday   1 day ago
//   Last Week   2 to 7 days ago
//   then rolling 7-day weeks counted back from 8 days ago: 8–14, 15–21, ...
//   each labeled with its first and last day, e.g. "Nov 16 - Nov 22".
//
// Groups come newest first, posts in each group newest first, and empty
// groups are left out.

export type DateGroupKind = "today" | "yesterday" | "lastWeek" | "week" | "undated";

export interface DateGroup<T> {
  key: string; // stable for the day, e.g. "today" or "week-2026-11-16"
  label: string;
  kind: DateGroupKind;
  posts: T[];
}

const DAY_MS = 86_400_000;
const LAST_WEEK_DAYS = 7;
const WEEK_DAYS = 7;

// The local calendar day of a date as a whole number. Built from the local
// year, month and day, so a 23- or 25-hour day around a clock change still
// counts as one day.
export const calendarDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;

// Calendar days from `date` to `now` (1 = yesterday), local time zone.
export const daysAgo = (date: Date, now: Date) => calendarDay(now) - calendarDay(date);

// A calendar day number is midnight UTC of that day, so format it in UTC.
const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dayLabelWithYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const dayParts = (day: number) => new Date(day * DAY_MS);
const isoDay = (day: number) => dayParts(day).toISOString().slice(0, 10);

function weekLabel(firstDay: number, lastDay: number, now: Date) {
  const sameYear =
    dayParts(firstDay).getUTCFullYear() === now.getFullYear() && dayParts(lastDay).getUTCFullYear() === now.getFullYear();
  const format = sameYear ? dayLabel : dayLabelWithYear;
  return `${format.format(dayParts(firstDay))} - ${format.format(dayParts(lastDay))}`;
}

export function groupPostsByDate<T extends { createdAt: string }>(posts: readonly T[], now: Date): DateGroup<T>[] {
  const today = calendarDay(now);
  const fixed: Record<"today" | "yesterday" | "lastWeek" | "undated", DateGroup<T>> = {
    today: { key: "today", label: "Today", kind: "today", posts: [] },
    yesterday: { key: "yesterday", label: "Yesterday", kind: "yesterday", posts: [] },
    lastWeek: { key: "last-week", label: "Last Week", kind: "lastWeek", posts: [] },
    undated: { key: "undated", label: "Date unknown", kind: "undated", posts: [] },
  };
  const weeks = new Map<number, DateGroup<T>>(); // by week index, 0 = days 8–14 ago

  // Newest first; posts with the same time keep their order from the server.
  // An unreadable date sorts last.
  const timed = posts.map((post) => {
    const time = new Date(post.createdAt).getTime();
    return { post, time, sortTime: Number.isNaN(time) ? -Infinity : time };
  });
  timed.sort((a, b) => (a.sortTime === b.sortTime ? 0 : b.sortTime > a.sortTime ? 1 : -1));

  for (const { post, time } of timed) {
    if (Number.isNaN(time)) {
      fixed.undated.posts.push(post);
      continue;
    }
    const ago = today - calendarDay(new Date(time));
    if (ago <= 0) fixed.today.posts.push(post);
    else if (ago === 1) fixed.yesterday.posts.push(post);
    else if (ago <= LAST_WEEK_DAYS) fixed.lastWeek.posts.push(post);
    else {
      const index = Math.floor((ago - LAST_WEEK_DAYS - 1) / WEEK_DAYS);
      let week = weeks.get(index);
      if (!week) {
        const lastDay = today - LAST_WEEK_DAYS - 1 - index * WEEK_DAYS;
        const firstDay = lastDay - (WEEK_DAYS - 1);
        week = { key: `week-${isoDay(firstDay)}`, label: weekLabel(firstDay, lastDay, now), kind: "week", posts: [] };
        weeks.set(index, week);
      }
      week.posts.push(post);
    }
  }

  const weekGroups = [...weeks.entries()].sort(([a], [b]) => a - b).map(([, group]) => group);
  return [fixed.today, fixed.yesterday, fixed.lastWeek, ...weekGroups, fixed.undated].filter((g) => g.posts.length > 0);
}

// Today, Yesterday and Last Week start open; weekly groups start closed unless
// they hold the open post. While searching, every group starts open so all
// matches show.
export function isOpenByDefault(
  group: DateGroup<{ _id: string }>,
  { selectedId, searching }: { selectedId?: string | null; searching: boolean }
) {
  if (searching || group.kind !== "week") return true;
  return !!selectedId && group.posts.some((post) => post._id === selectedId);
}
