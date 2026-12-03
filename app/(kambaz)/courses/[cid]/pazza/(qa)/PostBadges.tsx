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

// The author's role next to an answer. From the course roster when the author
// is on it, otherwise from the answer's kind (the server sets it from the role).
const ROLE_BADGE: Record<string, { label: string; className: string }> = {
  FACULTY: { label: "Instructor", className: "border-neutral-800 bg-neutral-800 text-white" },
  TA: { label: "TA", className: "border-neutral-400 bg-white text-neutral-800" },
  STUDENT: { label: "Student", className: "border-neutral-200 bg-neutral-100 text-neutral-700" },
};

export function RoleBadge({ role, kind }: { role: string | undefined; kind: "student" | "instructor" }) {
  const badgeFor = (role && ROLE_BADGE[role]) || ROLE_BADGE[kind === "instructor" ? "FACULTY" : "STUDENT"];
  return <span className={`${badge} ${badgeFor.className}`}>{badgeFor.label}</span>;
}

// Changed after it was posted (a view or a resolve doesn't count; the server
// doesn't touch updatedAt for those).
export const wasEdited = (doc: { createdAt: string; updatedAt: string }) =>
  new Date(doc.updatedAt).getTime() - new Date(doc.createdAt).getTime() > 1000;

// The state of a follow-up thread, for everyone.
export function ResolvedBadge({ resolved }: { resolved: boolean }) {
  return resolved ? (
    <span className={`${badge} border-green-200 bg-green-50 text-green-800`}>
      <FaCheck aria-hidden />
      Resolved
    </span>
  ) : (
    <span className={`${badge} border-amber-300 bg-amber-100 text-amber-900`}>Unresolved</span>
  );
}
