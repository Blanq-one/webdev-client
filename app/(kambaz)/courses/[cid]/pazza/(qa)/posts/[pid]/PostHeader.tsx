"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FaArrowLeft, FaEye, FaPen, FaTrash } from "react-icons/fa6";
import { isFaculty } from "../../../../../../account/roles";
import { useAccountStore } from "../../../../../../store/accountStore";
import { usePazzaFlashStore } from "../../../../../../store/pazzaFlashStore";
import { usePazzaFoldersStore } from "../../../../../../store/pazzaFoldersStore";
import { usePazzaPostStore, type PostDetail } from "../../../../../../store/pazzaPostStore";
import ConfirmInline from "../../../ConfirmInline";
import type { CourseMember } from "../../../members";
import { canModify } from "../../../permissions";
import { formatFullTime } from "../../../postTime";
import SafeHtml from "../../../SafeHtml";
import { deleteButton, errorMessage, linkClass, secondaryButton } from "../../../ui";
import { PostMarks, TypeBadge, wasEdited } from "../../PostBadges";
import { useListParams } from "../../useListParams";

const CONFIRM_ID = "wd-pazza-delete-post-confirm";

// Names of the people a private post went to, from the course roster.
function recipientText(ids: string[], members: Map<string, CourseMember>) {
  const names = ids.map((id) => members.get(id)?.name).filter((name): name is string => !!name);
  const unknown = ids.length - names.length;
  if (unknown > 0) names.push(`${unknown} ${unknown === 1 ? "other person" : "other people"}`);
  return names.join(", ");
}

// The top of an open post: what it is, who posted it and when, the details,
// and Edit / Delete for its author and Faculty.
export default function PostHeader({
  cid,
  post,
  members,
}: {
  cid: string;
  post: PostDetail;
  members: Map<string, CourseMember>;
}) {
  const router = useRouter();
  const currentUser = useAccountStore((state) => state.currentUser);
  const folders = usePazzaFoldersStore((state) => state.byCourse[cid]?.folders ?? null);
  const deletePost = usePazzaPostStore((state) => state.deletePost);
  const showFlash = usePazzaFlashStore((state) => state.show);
  const { homeHref, editHref } = useListParams(cid);

  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);

  const mayModify = canModify(currentUser, post);
  const isPrivate = post.postTo === "individuals";
  const seesRecipients = isPrivate && (post.author === currentUser?._id || isFaculty(currentUser));
  const folderNames = post.folders
    .map((id) => folders?.find((f) => f._id === id)?.name)
    .filter((name): name is string => !!name);
  const views = `${post.viewCount} ${post.viewCount === 1 ? "view" : "views"}`;

  const cancel = () => {
    setConfirming(false);
    setError(null);
    deleteRef.current?.focus();
  };

  const confirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deletePost(cid, post._id);
      showFlash("Post deleted.", `/courses/${cid}/pazza`);
      router.push(homeHref);
    } catch (err) {
      setError(`The post wasn't deleted: ${errorMessage(err)}`);
      setDeleting(false);
    }
  };

  return (
    <>
      <header>
        <Link href={homeHref} id="wd-pazza-back-to-list" className={`${linkClass} inline-flex min-h-10 items-center gap-1.5`}>
          <FaArrowLeft aria-hidden />
          Back to all posts
        </Link>

        <div className="mt-1 mb-2 flex flex-wrap items-center gap-2">
          <TypeBadge type={post.type} />
          <PostMarks post={post} />
        </div>
        <h2 id="wd-pazza-post-summary" className="m-0 text-xl font-semibold break-words text-neutral-900">
          {post.summary}
        </h2>

        <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-600">
          <span className="font-medium break-words text-neutral-800">{post.authorName}</span>
          <span aria-hidden>·</span>
          <time dateTime={post.createdAt}>{formatFullTime(post.createdAt)}</time>
          {wasEdited(post) && (
            <span className="text-neutral-500" title={`Edited ${formatFullTime(post.updatedAt)}`}>
              (edited)
            </span>
          )}
          <span aria-hidden>·</span>
          <span id="wd-pazza-post-views" className="inline-flex items-center gap-1" title={views}>
            <FaEye aria-hidden />
            {post.viewCount}
            <span className="sr-only">{post.viewCount === 1 ? " view" : " views"}</span>
          </span>
        </p>

        {folderNames.length > 0 && (
          <p className="m-0 mt-2 flex flex-wrap gap-1">
            <span className="sr-only">Folders:</span>
            {folderNames.map((name) => (
              <span key={name} className="rounded bg-neutral-100 px-2 text-xs leading-6 break-words text-neutral-700">
                {name}
              </span>
            ))}
          </p>
        )}

        {seesRecipients && post.recipients.length > 0 && (
          <p id="wd-pazza-post-recipients" className="m-0 mt-2 text-sm break-words text-neutral-600">
            <span className="font-medium text-neutral-800">Posted to:</span> {recipientText(post.recipients, members)}
            <span className="text-neutral-500"> (and instructors)</span>
          </p>
        )}
      </header>

      <SafeHtml id="wd-pazza-post-details" html={post.details} className="mt-4 min-w-0 text-sm text-neutral-900" />

      {mayModify && (
        <div className="mt-4">
          <div className="flex flex-wrap gap-2">
            <Link href={editHref(post._id)} id="wd-pazza-edit-post-btn" className={secondaryButton}>
              <FaPen aria-hidden />
              Edit<span className="sr-only"> post</span>
            </Link>
            <button
              ref={deleteRef}
              type="button"
              id="wd-pazza-delete-post-btn"
              className={deleteButton}
              aria-expanded={confirming}
              aria-controls={confirming ? CONFIRM_ID : undefined}
              disabled={deleting}
              onClick={() => (confirming ? cancel() : setConfirming(true))}
            >
              <FaTrash aria-hidden />
              Delete<span className="sr-only"> post</span>
            </button>
          </div>
          {confirming && (
            <ConfirmInline
              id={CONFIRM_ID}
              confirmLabel="Delete post"
              busyLabel="Deleting…"
              busy={deleting}
              error={error}
              onConfirm={() => void confirmDelete()}
              onCancel={cancel}
            >
              Delete this post? Its answers and follow-up discussion will be deleted too. This can&apos;t be undone.
            </ConfirmInline>
          )}
        </div>
      )}
    </>
  );
}
