"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAccountStore } from "../../../../../../store/accountStore";
import { isUnavailable, postKey, usePazzaPostStore } from "../../../../../../store/pazzaPostStore";
import { useListParams } from "../../../(qa)/useListParams";
import type { PazzaPost } from "../../../client";
import type { CourseMember } from "../../../members";
import PostForm from "../../../new/PostForm";
import { canModify } from "../../../permissions";
import { linkClass, secondaryButton } from "../../../ui";

const panel = "w-full min-w-0 max-w-3xl rounded border border-solid border-neutral-200 bg-white p-4 shadow-sm sm:p-5";

export default function EditPost({ cid, pid, members }: { cid: string; pid: string; members: CourseMember[] }) {
  const router = useRouter();
  const currentUser = useAccountStore((state) => state.currentUser);
  const slot = usePazzaPostStore((state) => state.byPost[postKey(cid, pid)]);
  const loadPost = usePazzaPostStore((state) => state.loadPost);
  const { homeHref, postHref } = useListParams(cid);
  const doneHref = postHref(pid);

  // Coming from the post, it's already loaded. Otherwise (a reload here) fetch
  // it: that counts as opening it, which counts a view once per person.
  useEffect(() => {
    const current = usePazzaPostStore.getState().byPost[postKey(cid, pid)];
    if (!current?.post && current?.status !== "loading") void loadPost(cid, pid);
  }, [cid, pid, loadPost]);

  // The form is filled once, from the first copy we get; later updates to the
  // store (e.g. this save) don't reset what you're typing.
  const [initial, setInitial] = useState<PazzaPost | null>(null);
  if (!initial && slot?.post && !isUnavailable(slot)) setInitial(slot.post);

  const allowed = initial !== null && canModify(currentUser, initial);
  useEffect(() => {
    if (initial && !allowed) router.replace(doneHref);
  }, [initial, allowed, doneHref, router]);

  if (initial && allowed) return <PostForm cid={cid} members={members} editing={{ post: initial, doneHref }} />;

  if (initial) {
    return (
      <p role="status" className="m-0 text-sm text-neutral-600">
        Only the author or an instructor can edit this post. Taking you back to it…
      </p>
    );
  }

  if (isUnavailable(slot)) {
    return (
      <div id="wd-pazza-post-missing" role="alert" className={panel}>
        <h2 className="m-0 mb-1 text-lg font-semibold text-neutral-900">This post isn&apos;t available</h2>
        <p className="m-0 mb-3 text-sm text-neutral-600">It may have been deleted, or it wasn&apos;t posted to you.</p>
        <Link href={homeHref} id="wd-pazza-back-to-qa" className={linkClass}>
          Back to Q&amp;A
        </Link>
      </div>
    );
  }

  if (slot?.status === "error") {
    return (
      <div role="alert" className={panel}>
        <h2 className="m-0 mb-1 text-lg font-semibold text-neutral-900">Couldn&apos;t load this post</h2>
        <p className="m-0 mb-3 text-sm break-words text-neutral-600">{slot.error}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={secondaryButton} onClick={() => void loadPost(cid, pid)}>
            Try again
          </button>
          <Link href={doneHref} className={linkClass}>
            Back to the post
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div role="status" className={`${panel} space-y-3`}>
      <span className="sr-only">Loading post…</span>
      <span aria-hidden className="block h-6 w-32 animate-pulse rounded bg-neutral-200" />
      <span aria-hidden className="block h-10 w-full animate-pulse rounded bg-neutral-100" />
      <span aria-hidden className="block h-40 w-full animate-pulse rounded bg-neutral-100" />
    </div>
  );
}
