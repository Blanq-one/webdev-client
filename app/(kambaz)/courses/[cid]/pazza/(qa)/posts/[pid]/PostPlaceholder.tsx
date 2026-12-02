"use client";
import Link from "next/link";
import { usePazzaPostsStore } from "../../../../../../store/pazzaPostsStore";
import { formatFullTime } from "../../../postTime";
import { linkClass, secondaryButton } from "../../../ui";
import { PostMarks, TypeBadge } from "../../PostBadges";
import { useListParams } from "../../useListParams";

// Right pane for an open post, built only from the list data (summary, type,
// author, date). The full post, answers and follow-ups come with the viewer.
export default function PostPlaceholder({ cid, pid }: { cid: string; pid: string }) {
  const slot = usePazzaPostsStore((state) => state.byCourse[cid]);
  const { homeHref, filtered, setFilter } = useListParams(cid);
  const post = slot?.known[pid];

  if (post) {
    return (
      <article id="wd-pazza-post" aria-labelledby="wd-pazza-post-summary">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <TypeBadge type={post.type} />
          <PostMarks post={post} />
        </div>
        <h3 id="wd-pazza-post-summary" className="m-0 text-xl font-semibold break-words text-neutral-900">
          {post.summary}
        </h3>
        <p className="m-0 mt-1 text-sm text-neutral-600">
          <span className="font-medium text-neutral-800">{post.authorName}</span>
          {" · "}
          <time dateTime={post.createdAt}>{formatFullTime(post.createdAt)}</time>
        </p>
        <p className="m-0 mt-4 rounded border border-dashed border-neutral-300 bg-neutral-50 p-3 text-sm text-neutral-600">
          The full post, its answers and follow-up discussion will show here.
        </p>
        <Link href={homeHref} id="wd-pazza-back-to-list" className={`${linkClass} mt-3 inline-block`}>
          Back to all posts
        </Link>
      </article>
    );
  }

  // Not in any list yet: wait for the newest list before saying it's missing.
  if (!slot || slot.status === "loading") {
    return (
      <div role="status" className="space-y-2">
        <span className="sr-only">Loading post…</span>
        <span aria-hidden className="block h-5 w-20 animate-pulse rounded bg-neutral-200" />
        <span aria-hidden className="block h-6 w-3/4 animate-pulse rounded bg-neutral-200" />
        <span aria-hidden className="block h-4 w-1/3 animate-pulse rounded bg-neutral-100" />
      </div>
    );
  }

  return (
    <div id="wd-pazza-post-missing" role="alert">
      <h3 className="m-0 mb-1 text-base font-semibold text-neutral-900">
        {slot.status === "error" ? "Couldn't load this post" : "This post isn't available"}
      </h3>
      <p className="m-0 mb-3 text-sm text-neutral-600">
        {slot.status === "error"
          ? slot.error
          : "It may have been deleted, or it wasn't posted to you."}
        {slot.status !== "error" && filtered && " Your search or folder filter might also be hiding it."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link href={homeHref} id="wd-pazza-back-to-qa" className={linkClass}>
          Back to Q&amp;A
        </Link>
        {slot.status !== "error" && filtered && (
          <button type="button" className={secondaryButton} onClick={() => setFilter({ folder: "", q: "" }, "push")}>
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
