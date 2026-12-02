import { FaCheck, FaLock } from "react-icons/fa6";
import type { PostListItem } from "../client";

const badge = "inline-flex items-center gap-1 rounded border border-solid px-1.5 text-xs leading-5 font-semibold";

export function TypeBadge({ type }: { type: PostListItem["type"] }) {
  return type === "note" ? (
    <span className={`${badge} border-amber-200 bg-amber-50 text-amber-800`}>Note</span>
  ) : (
    <span className={`${badge} border-red-200 bg-red-50 text-red-700`}>Question</span>
  );
}

// "Answered" for a question with at least one answer, "Private" for a post to
// selected people. Nothing for anything else.
export function PostMarks({ post }: { post: Pick<PostListItem, "type" | "answered" | "postTo"> }) {
  return (
    <>
      {post.type === "question" && post.answered && (
        <span className={`${badge} border-green-200 bg-green-50 text-green-800`}>
          <FaCheck aria-hidden />
          Answered
        </span>
      )}
      {post.postTo === "individuals" && (
        <span className={`${badge} border-neutral-300 bg-neutral-50 text-neutral-700`} title="Visible only to the people it was posted to and instructors">
          <FaLock aria-hidden />
          Private
        </span>
      )}
    </>
  );
}
