"use client";
import Link from "next/link";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { useAccountStore } from "../../../../store/accountStore";
import { useCoursesStore } from "../../../../store/coursesStore";
import { isFiltered, usePazzaPostsStore } from "../../../../store/pazzaPostsStore";
import { usePazzaStatsStore, type PazzaStats } from "../../../../store/pazzaStatsStore";
import { linkClass, secondaryButton } from "../ui";
import { useListParams } from "./useListParams";

const number = new Intl.NumberFormat("en-US");
const ignore = () => {}; // a failed fetch is shown from the store

// Columns follow the pane's width (a container query), not the window's.
const grid = "m-0 grid grid-cols-1 gap-3 @sm:grid-cols-2 @xl:grid-cols-3";
const card =
  "flex min-w-0 flex-col items-center rounded border border-solid border-neutral-200 bg-white px-3 py-4 text-center";
const groupHeading = "m-0 mb-2 text-xs font-semibold tracking-wide text-neutral-600 uppercase";

// One number. Inside a <dl>, so it reads "label, value", then the helper line.
function StatCard({
  id,
  label,
  value,
  helper,
  tone = "text-neutral-900",
  action,
}: {
  id: string;
  label: string;
  value: number;
  helper: string;
  tone?: string;
  action?: ReactNode;
}) {
  return (
    <div id={id} className={card}>
      <dt className="text-sm font-semibold break-words text-neutral-800">{label}</dt>
      <dd className={`m-0 mt-1 text-3xl leading-tight font-bold tabular-nums ${tone}`}>{number.format(value)}</dd>
      <dd className="m-0 mt-1 text-xs break-words text-neutral-600">{helper}</dd>
      {action && <dd className="m-0 mt-1">{action}</dd>}
    </div>
  );
}

function SkeletonCards({ count }: { count: number }) {
  return (
    <div aria-hidden className={grid}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={card}>
          <span className="block h-4 w-24 animate-pulse rounded bg-neutral-200" />
          <span className="mt-2 block h-8 w-12 animate-pulse rounded bg-neutral-200" />
          <span className="mt-2 block h-3 w-32 animate-pulse rounded bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}

const summaryOf = (s: PazzaStats) =>
  `${s.unreadCount} unread, ${s.unansweredCount} unanswered, ${s.totalPosts} total posts, ` +
  `${s.studentResponseCount} student and ${s.instructorResponseCount} instructor responses, ${s.enrolledCount} enrolled.`;

// The Q&A home's right pane when no post is open. The server counts only what
// this user may see, so everyone gets the same panel.
export default function ClassAtAGlance({ cid }: { cid: string }) {
  const currentUser = useAccountStore((state) => state.currentUser);
  const courseName = useCoursesStore((state) => state.courses.find((c) => c._id === cid)?.name);
  const slot = usePazzaStatsStore((state) => state.byCourse[cid]);
  const watchStats = usePazzaStatsStore((state) => state.watchStats);
  const loadStats = usePazzaStatsStore((state) => state.loadStats);
  const listSlot = usePazzaPostsStore((state) => state.byCourse[cid]);
  const { postHref } = useListParams(cid);
  const newPostHref = `/courses/${cid}/pazza/new`;

  // Fetches when the panel appears (unless the numbers just came in), and
  // again after changes while it's showing.
  useEffect(() => watchStats(cid), [cid, watchStats]);

  // Numbers fetched for someone else (signed in as another user) don't count.
  const stats = slot?.stats && slot.userId === currentUser?._id ? slot.stats : null;
  const refreshing = slot?.status === "loading";

  // Read out the numbers when they change after the first load.
  const summary = stats ? summaryOf(stats) : null;
  const [seen, setSeen] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  if (summary !== null && summary !== seen) {
    setSeen(summary);
    if (seen !== null) setAnnouncement(`Class at a glance updated: ${summary}`);
  }

  // "View" goes to the newest matching post in the list the sidebar already
  // has (no extra request). With a filter on, that's every post seen so far.
  const candidates = useMemo(() => {
    if (!listSlot) return [];
    if (listSlot.posts && !isFiltered(listSlot.filter)) return listSlot.posts;
    return Object.values(listSlot.known).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [listSlot]);
  const firstUnread = candidates.find((p) => !p.isRead);
  const firstUnanswered = candidates.find((p) => p.type === "question" && !p.answered);
  const viewLink = (pid: string | undefined, what: string) =>
    pid ? (
      <Link href={postHref(pid)} className={`${linkClass} inline-flex min-h-10 items-center px-2 font-medium`}>
        View<span className="sr-only"> the newest {what}</span>
      </Link>
    ) : undefined;

  const retry = () => void loadStats(cid).catch(ignore);
  let body;

  if (!stats && slot?.status === "error") {
    body = (
      <div
        id="wd-pazza-glance-error"
        role="alert"
        className="rounded border border-solid border-red-200 bg-red-50 p-3 text-sm text-red-800"
      >
        <p className="m-0 mb-2 break-words">
          <strong>Couldn&apos;t load the class stats.</strong> {slot.error}
        </p>
        <button type="button" id="wd-pazza-glance-retry" className={secondaryButton} onClick={retry}>
          Try again
        </button>
      </div>
    );
  } else if (!stats) {
    body = (
      <div role="status" className="space-y-5">
        <span className="sr-only">Loading class stats…</span>
        <SkeletonCards count={3} />
        <SkeletonCards count={3} />
      </div>
    );
  } else {
    const { unreadCount: unread, unansweredCount: unanswered, totalPosts: total } = stats;
    body = (
      <>
        {slot?.status === "error" && (
          <div
            role="alert"
            className="mb-3 flex flex-col gap-2 rounded border border-solid border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 sm:flex-row sm:items-center"
          >
            <p className="m-0 min-w-0 flex-1 break-words">
              <strong>Couldn&apos;t refresh these numbers.</strong> {slot.error}
            </p>
            <button type="button" id="wd-pazza-glance-retry" className={secondaryButton} onClick={retry}>
              Try again
            </button>
          </div>
        )}
        <div
          aria-busy={refreshing || undefined}
          className={"space-y-5 transition-opacity " + (refreshing ? "opacity-60" : "")}
        >
          <section aria-labelledby="wd-pazza-glance-posts">
            <h3 id="wd-pazza-glance-posts" className={groupHeading}>
              Posts
            </h3>
            <dl className={grid}>
              <StatCard
                id="wd-pazza-stat-unread"
                label="Unread posts"
                value={unread}
                tone={unread > 0 ? "text-red-700" : undefined}
                helper={unread > 0 ? `${unread === 1 ? "A post" : "Posts"} you haven't opened yet` : "You're all caught up"}
                action={unread > 0 ? viewLink(firstUnread?._id, "unread post") : undefined}
              />
              <StatCard
                id="wd-pazza-stat-unanswered"
                label="Unanswered questions"
                value={unanswered}
                tone={unanswered > 0 ? "text-amber-800" : undefined}
                helper={
                  unanswered > 0
                    ? "Questions with no answers yet"
                    : total > 0
                      ? "Every question has an answer"
                      : "No questions yet"
                }
                action={unanswered > 0 ? viewLink(firstUnanswered?._id, "unanswered question") : undefined}
              />
              <StatCard
                id="wd-pazza-stat-total"
                label="Total posts"
                value={total}
                helper={total > 0 ? "Questions and notes you can see" : "No posts yet. Be the first to ask a question."}
              />
            </dl>
          </section>

          <section aria-labelledby="wd-pazza-glance-responses" aria-describedby="wd-pazza-glance-responses-note">
            <h3 id="wd-pazza-glance-responses" className={groupHeading}>
              Responses and enrollment
            </h3>
            <p id="wd-pazza-glance-responses-note" className="m-0 mb-2 text-xs text-neutral-600">
              Responses count answers only, not follow-up discussion.
            </p>
            <dl className={grid}>
              <StatCard
                id="wd-pazza-stat-student-responses"
                label="Student responses"
                value={stats.studentResponseCount}
                helper={stats.studentResponseCount > 0 ? "Answers from students and TAs" : "No student answers yet"}
              />
              <StatCard
                id="wd-pazza-stat-instructor-responses"
                label="Instructor responses"
                value={stats.instructorResponseCount}
                helper={stats.instructorResponseCount > 0 ? "Answers from instructors" : "No instructor answers yet"}
              />
              <StatCard
                id="wd-pazza-stat-enrolled"
                label="Enrolled"
                value={stats.enrolledCount}
                helper={`${stats.enrolledCount === 1 ? "Person" : "People"} enrolled in this course`}
              />
            </dl>
          </section>
        </div>
      </>
    );
  }

  return (
    <div id="wd-pazza-glance" className="@container min-w-0">
      <h2 className="m-0 text-lg font-semibold text-neutral-900">Class at a glance</h2>
      <p className="m-0 mb-4 text-sm break-words text-neutral-600">{courseName ?? `Course ${cid}`}</p>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {body}
      <p className="m-0 mt-5 border-0 border-t border-solid border-neutral-200 pt-3 text-sm text-neutral-600">
        Select a post from the list to read it.{" "}
        <Link href={newPostHref} id="wd-pazza-glance-new-post" className={`${linkClass} font-medium`}>
          New Post
        </Link>
      </p>
    </div>
  );
}
