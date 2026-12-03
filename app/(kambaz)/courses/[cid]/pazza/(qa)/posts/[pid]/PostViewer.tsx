"use client";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { isFaculty } from "../../../../../../account/roles";
import { useAccountStore } from "../../../../../../store/accountStore";
import { isUnavailable, postKey, usePazzaPostStore } from "../../../../../../store/pazzaPostStore";
import type { CourseMember } from "../../../members";
import { linkClass, secondaryButton } from "../../../ui";
import { useAnnouncer } from "../../../useAnnouncer";
import { useListParams } from "../../useListParams";
import AnswersSection from "./AnswersSection";
import FollowupsSection from "./FollowupsSection";
import PostHeader from "./PostHeader";

// The right pane for an open post: the post, its student and instructor
// answers, and the follow-up discussion. Everything shown is what the server
// last sent; writes update it from their responses.
export default function PostViewer({ cid, pid, members }: { cid: string; pid: string; members: CourseMember[] }) {
  const currentUser = useAccountStore((state) => state.currentUser);
  const slot = usePazzaPostStore((state) => state.byPost[postKey(cid, pid)]);
  const loadPost = usePazzaPostStore((state) => state.loadPost);
  const { homeHref } = useListParams(cid);
  const { announcement, announce } = useAnnouncer();
  const byId = useMemo(() => new Map(members.map((m) => [m._id, m])), [members]);

  // Each time you open a post. While a fetch for it is running, asking again
  // (React's dev mode runs effects twice) reuses it, so there's one request.
  useEffect(() => {
    void loadPost(cid, pid);
  }, [cid, pid, loadPost]);

  const post = slot?.post ?? null;
  const faculty = isFaculty(currentUser);
  let body;

  if (slot?.deleted) {
    body = <p className="m-0 text-sm text-neutral-600">Post deleted. Going back to Q&amp;A…</p>;
  } else if (isUnavailable(slot)) {
    body = (
      <div id="wd-pazza-post-missing" role="alert">
        <h2 className="m-0 mb-1 text-base font-semibold text-neutral-900">This post isn&apos;t available</h2>
        <p className="m-0 mb-3 text-sm text-neutral-600">It may have been deleted, or it wasn&apos;t posted to you.</p>
        <Link href={homeHref} id="wd-pazza-back-to-qa" className={linkClass}>
          Back to Q&amp;A
        </Link>
      </div>
    );
  } else if (post) {
    body = (
      <article id="wd-pazza-post" aria-labelledby="wd-pazza-post-summary" aria-busy={slot?.status === "loading" || undefined}>
        {slot?.status === "error" && (
          <div role="alert" className="mb-3 flex flex-col gap-2 rounded border border-solid border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 sm:flex-row sm:items-center">
            <p className="m-0 min-w-0 flex-1 break-words">
              <strong>Couldn&apos;t refresh this post.</strong> {slot.error} This is the last copy loaded.
            </p>
            <button type="button" className={secondaryButton} onClick={() => void loadPost(cid, pid)}>
              Try again
            </button>
          </div>
        )}
        <PostHeader cid={cid} post={post} members={byId} />
        <AnswersSection cid={cid} post={post} kind="student" canCompose={!faculty} members={byId} announce={announce} />
        <AnswersSection cid={cid} post={post} kind="instructor" canCompose={faculty} members={byId} announce={announce} />
        <FollowupsSection cid={cid} post={post} announce={announce} />
      </article>
    );
  } else if (slot?.status === "error") {
    body = (
      <div role="alert">
        <h2 className="m-0 mb-1 text-base font-semibold text-neutral-900">Couldn&apos;t load this post</h2>
        <p className="m-0 mb-3 text-sm break-words text-neutral-600">{slot.error}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" id="wd-pazza-post-retry" className={secondaryButton} onClick={() => void loadPost(cid, pid)}>
            Try again
          </button>
          <Link href={homeHref} className={linkClass}>
            Back to Q&amp;A
          </Link>
        </div>
      </div>
    );
  } else {
    body = (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading post…</span>
        <span aria-hidden className="block h-4 w-28 animate-pulse rounded bg-neutral-100" />
        <span aria-hidden className="block h-5 w-20 animate-pulse rounded bg-neutral-200" />
        <span aria-hidden className="block h-7 w-3/4 animate-pulse rounded bg-neutral-200" />
        <span aria-hidden className="block h-4 w-1/3 animate-pulse rounded bg-neutral-100" />
        <span aria-hidden className="block h-24 w-full animate-pulse rounded bg-neutral-100" />
        <span aria-hidden className="block h-16 w-full animate-pulse rounded bg-neutral-100" />
      </div>
    );
  }

  return (
    <>
      {/* "Answer posted." and the like, for screen readers. Always on the page. */}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {body}
    </>
  );
}
