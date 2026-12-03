"use client";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { useAccountStore } from "../../../store/accountStore";
import { useCoursesStore } from "../../../store/coursesStore";
import { usePazzaStatsStore } from "../../../store/pazzaStatsStore";
import { signinPathFor } from "../../../account/redirects";
import { isApiError } from "../../../../lib/api";
import PazzaNav from "./PazzaNav";
import { CourseLinks, PazzaLoading, PazzaMessage, secondaryAction } from "./PazzaMessage";

type Outcome = { ok: true } | { ok: false; status: number; message: string };

// Wraps every Pazza page: signed in, then asks the server whether this user
// can open this course's Pazza. The server stays the real authority.
export default function PazzaShell({ cid, children }: { cid: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() ?? `/courses/${cid}/pazza`;
  const currentUser = useAccountStore((state) => state.currentUser);
  const status = useAccountStore((state) => state.status);
  const clearSession = useAccountStore((state) => state.clearSession);
  const courseName = useCoursesStore((state) => state.courses.find((c) => c._id === cid)?.name);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; outcome: Outcome } | null>(null);

  // Not signed in: go sign in, then come back to this exact page.
  useEffect(() => {
    if (status === "ready" && !currentUser) router.replace(signinPathFor(pathname));
  }, [status, currentUser, pathname, router]);

  // One access check per course + user (+ retry). A stale result for a
  // different key is ignored, which shows the loading state instead. It goes
  // through the stats store, so Class at a glance can use the same response.
  const requestKey = currentUser ? `${cid}|${currentUser._id}|${attempt}` : null;
  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    usePazzaStatsStore.getState().loadStats(cid).then(
      () => {
        if (!cancelled) setResult({ key: requestKey, outcome: { ok: true } });
      },
      (err: unknown) => {
        if (cancelled) return;
        if (isApiError(err, 401)) {
          clearSession(); // session expired on the server; the effect above redirects
          return;
        }
        setResult({
          key: requestKey,
          outcome: {
            ok: false,
            status: isApiError(err) ? err.status : 0,
            message: err instanceof Error ? err.message : "Something went wrong",
          },
        });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [cid, requestKey, clearSession]);

  if (status !== "ready") return <PazzaLoading label="Loading Pazza…" />;
  if (!currentUser) return <PazzaLoading label="Redirecting to sign in…" />;
  const outcome = result?.key === requestKey ? result.outcome : null;
  if (!outcome) return <PazzaLoading label="Loading Pazza…" />;

  if (!outcome.ok) {
    if (outcome.status === 403) {
      return (
        <PazzaMessage title="You're not enrolled in this course" actions={<CourseLinks cid={cid} />}>
          Pazza for {courseName ?? `course ${cid}`} is only open to people enrolled in it. Ask your
          instructor to add you, or pick one of your own courses from the Dashboard.
        </PazzaMessage>
      );
    }
    if (outcome.status === 404) {
      return (
        <PazzaMessage title="This course isn't on Pazza" actions={<CourseLinks cid={cid} />}>
          The server doesn&apos;t have a course with id <code>{cid}</code>, so there&apos;s no Pazza
          board for it.
        </PazzaMessage>
      );
    }
    return (
      <PazzaMessage
        title="Couldn't load Pazza"
        actions={
          <>
            <button type="button" className={secondaryAction} onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
            <CourseLinks cid={cid} />
          </>
        }
      >
        {outcome.message}
      </PazzaMessage>
    );
  }

  return (
    <div id="wd-pazza">
      <PazzaNav cid={cid} user={currentUser} />
      {children}
    </div>
  );
}
