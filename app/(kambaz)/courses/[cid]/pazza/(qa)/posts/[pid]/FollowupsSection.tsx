"use client";
import { useEffect, useRef, useState } from "react";
import { FaChevronRight, FaCircleCheck, FaPen, FaRegCircle, FaReply, FaTrash } from "react-icons/fa6";
import { useAccountStore } from "../../../../../../store/accountStore";
import { countFollowups, usePazzaPostStore, type FollowupNode, type PostDetail } from "../../../../../../store/pazzaPostStore";
import ConfirmInline from "../../../ConfirmInline";
import { canModify } from "../../../permissions";
import { formatFullTime, formatListTime } from "../../../postTime";
import { useNow } from "../../../useNow";
import { useSectionWrite, type SectionWrite } from "../../../useSectionWrite";
import { errorMessage, errorText, quietButton, quietDeleteButton } from "../../../ui";
import { ResolvedBadge, wasEdited } from "../../PostBadges";
import PlainTextForm from "./PlainTextForm";

// Replies indent under their parent this many levels deep; deeper ones line up
// with the fourth level (and say who they answer), so phones stay readable.
const MAX_INDENT = 4;

type Shared = {
  cid: string;
  pid: string;
  now: number;
  write: SectionWrite;
  announce: (message: string) => void;
};

// Follow-up discussion: threads of plain-text comments. Each thread can be
// marked resolved by its author or Faculty. One write at a time for the whole
// section.
export default function FollowupsSection({
  cid,
  post,
  announce,
}: {
  cid: string;
  post: PostDetail;
  announce: (message: string) => void;
}) {
  const now = useNow();
  const write = useSectionWrite();
  const addFollowup = usePazzaPostStore((state) => state.addFollowup);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const total = countFollowups(post.followups);
  const shared: Shared = { cid, pid: post._id, now, write, announce };

  return (
    <section id="wd-pazza-followups" aria-labelledby="wd-pazza-followups-heading" className="mt-6 min-w-0">
      <h3
        ref={headingRef}
        id="wd-pazza-followups-heading"
        tabIndex={-1}
        className="m-0 flex items-center gap-2 rounded text-base font-semibold text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      >
        Follow-up Discussion
        <span className="rounded-full bg-neutral-100 px-2 text-xs leading-5 font-normal text-neutral-600">
          {total}
          <span className="sr-only">{total === 1 ? " follow-up" : " follow-ups"}</span>
        </span>
      </h3>

      <div className="mt-3 rounded border border-solid border-neutral-200 bg-neutral-50 p-3">
        <PlainTextForm
          id="wd-pazza-followup-new"
          label="Start a new discussion"
          placeholder="Ask a follow-up question or comment on this post"
          submitLabel="Post follow-up"
          busyLabel="Posting…"
          busy={write.busy === "new"}
          disabled={write.busy !== null}
          emptyMessage="Write your follow-up first."
          onSubmit={async (text) => {
            const done = await write.run("new", () => addFollowup(cid, post._id, text, null));
            if (done) announce("Follow-up posted.");
            return done;
          }}
        />
      </div>

      {post.followups.length === 0 ? (
        <p className="m-0 mt-3 text-sm text-neutral-500">No follow-up discussion yet.</p>
      ) : (
        <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
          {post.followups.map((thread) => (
            <FollowupThread key={thread._id} {...shared} thread={thread} onRemoved={() => headingRef.current?.focus()} />
          ))}
        </ul>
      )}
    </section>
  );
}

function FollowupThread({ thread, onRemoved, ...shared }: Shared & { thread: FollowupNode; onRemoved: () => void }) {
  const { cid, pid, write, announce } = shared;
  const currentUser = useAccountStore((state) => state.currentUser);
  const toggleResolved = usePazzaPostStore((state) => state.toggleResolved);
  const [collapsed, setCollapsed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = `wd-pazza-thread-${thread._id}`;
  const canToggle = canModify(currentUser, thread); // the thread's author, or Faculty
  const hidden = thread.resolved && collapsed; // only resolved threads collapse
  const replies = countFollowups(thread.replies);

  const toggle = async () => {
    setError(null);
    let resolved = thread.resolved;
    try {
      const done = await write.run(`resolve:${thread._id}`, async () => {
        resolved = (await toggleResolved(cid, pid, thread._id)).resolved;
      });
      if (done) announce(resolved ? "Thread marked resolved." : "Thread marked unresolved.");
    } catch (err) {
      setError(`Couldn't change whether it's resolved: ${errorMessage(err)}`);
    }
  };

  return (
    <li
      id={id}
      className={
        "min-w-0 rounded border border-l-4 border-solid p-3 " +
        (thread.resolved ? "border-neutral-200 border-l-green-600 bg-white" : "border-amber-200 border-l-amber-500 bg-amber-50")
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <ResolvedBadge resolved={thread.resolved} />
        {canToggle && (
          <button
            type="button"
            aria-pressed={thread.resolved}
            disabled={write.busy !== null}
            title={thread.resolved ? "Mark this thread unresolved" : "Mark this thread resolved"}
            onClick={() => void toggle()}
            className={
              "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded border border-solid px-3 text-sm " +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60 " +
              (thread.resolved
                ? "border-green-700 bg-green-700 text-white hover:bg-green-800"
                : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100")
            }
          >
            {thread.resolved ? <FaCircleCheck aria-hidden /> : <FaRegCircle aria-hidden />}
            {write.busy === `resolve:${thread._id}` ? "Saving…" : "Resolved"}
          </button>
        )}
        {thread.resolved && (
          <button
            type="button"
            aria-expanded={!hidden}
            aria-controls={`${id}-body`}
            onClick={() => setCollapsed((c) => !c)}
            className={`${quietButton} ml-auto`}
          >
            <FaChevronRight aria-hidden className={"transition-transform " + (hidden ? "" : "rotate-90")} />
            {hidden ? "Show thread" : "Hide thread"}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className={errorText}>
          {error}
        </p>
      )}

      {hidden && (
        <p className="m-0 mt-2 line-clamp-1 text-sm break-words text-neutral-600">
          <span className="font-medium text-neutral-800">{thread.authorName}:</span> {thread.content}
          {replies > 0 && ` · ${replies} ${replies === 1 ? "reply" : "replies"}`}
        </p>
      )}
      <div id={`${id}-body`} hidden={hidden} className={hidden ? "hidden" : "mt-2"}>
        <FollowupItem {...shared} node={thread} depth={0} parentName={null} onRemoved={onRemoved} />
      </div>
    </li>
  );
}

type Mode = "view" | "reply" | "edit" | "confirm";

// One follow-up (the top of a thread or a reply) and the replies under it.
function FollowupItem({
  node,
  depth,
  parentName,
  onRemoved,
  ...shared
}: Shared & {
  node: FollowupNode;
  depth: number; // 0 for the top of a thread
  parentName: string | null;
  onRemoved: () => void; // moves focus somewhere that still exists
}) {
  const { cid, pid, now, write, announce } = shared;
  const currentUser = useAccountStore((state) => state.currentUser);
  const addFollowup = usePazzaPostStore((state) => state.addFollowup);
  const editFollowup = usePazzaPostStore((state) => state.editFollowup);
  const deleteFollowup = usePazzaPostStore((state) => state.deleteFollowup);

  const [mode, setMode] = useState<Mode>("view");
  const [error, setError] = useState<string | null>(null);
  const replyRef = useRef<HTMLButtonElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  // A button to focus once the next render is on screen (it may not exist yet).
  const focusNext = useRef<"reply" | "edit" | "delete" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    ({ reply: replyRef, edit: editRef, delete: deleteRef })[target].current?.focus();
  });

  const id = `wd-pazza-followup-${node._id}`;
  const mayModify = canModify(currentUser, node);
  const busy = write.busy !== null;
  const deleting = write.busy === `delete:${node._id}`;
  const replyCount = countFollowups(node.replies);
  const what = depth === 0 ? "follow-up" : "reply";

  const back = (to: "reply" | "edit" | "delete") => {
    focusNext.current = to;
    setMode("view");
    setError(null);
  };

  const remove = async () => {
    setError(null);
    try {
      if (await write.run(`delete:${node._id}`, () => deleteFollowup(cid, pid, node._id))) {
        announce(depth === 0 ? "Follow-up deleted." : "Reply deleted.");
        onRemoved();
      }
    } catch (err) {
      setError(`It wasn't deleted: ${errorMessage(err)}`);
    }
  };

  return (
    <div id={id} className="min-w-0">
      <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-600">
        <span className="font-medium break-words text-neutral-900">{node.authorName}</span>
        <time dateTime={node.createdAt} title={formatFullTime(node.createdAt)} className="text-xs">
          {formatListTime(node.createdAt, now)}
        </time>
        {wasEdited(node) && (
          <span className="text-xs text-neutral-500" title={`Edited ${formatFullTime(node.updatedAt)}`}>
            (edited)
          </span>
        )}
        {depth > MAX_INDENT && parentName && (
          <span className="text-xs break-words text-neutral-500">replying to {parentName}</span>
        )}
      </p>

      {mode === "edit" ? (
        <div className="mt-1">
          <PlainTextForm
            id={`${id}-edit`}
            label={`Edit ${what} by ${node.authorName}`}
            hideLabel
            placeholder={`Write your ${what}`}
            initialText={node.content}
            submitLabel="Save"
            busyLabel="Saving…"
            busy={write.busy === `edit:${node._id}`}
            disabled={busy}
            emptyMessage={`A ${what} can't be empty.`}
            autoFocus
            onSubmit={async (text) => {
              if (text === node.content) {
                back("edit"); // nothing changed
                return false;
              }
              if (await write.run(`edit:${node._id}`, () => editFollowup(cid, pid, node._id, text))) {
                announce(depth === 0 ? "Follow-up saved." : "Reply saved.");
                back("edit");
              }
              return false;
            }}
            onCancel={() => back("edit")}
          />
        </div>
      ) : (
        // Plain text, as typed: tags show as tags, line breaks are kept.
        <p className="m-0 mt-1 text-sm whitespace-pre-wrap break-words text-neutral-900">{node.content}</p>
      )}

      {mode !== "edit" && (
        <div className="mt-1 flex flex-wrap gap-1">
          <button
            ref={replyRef}
            type="button"
            className={quietButton}
            aria-expanded={mode === "reply"}
            aria-controls={mode === "reply" ? `${id}-reply` : undefined}
            onClick={() => (mode === "reply" ? back("reply") : setMode("reply"))}
          >
            <FaReply aria-hidden />
            Reply<span className="sr-only"> to {node.authorName}</span>
          </button>
          {mayModify && (
            <>
              <button ref={editRef} type="button" className={quietButton} onClick={() => setMode("edit")}>
                <FaPen aria-hidden />
                Edit<span className="sr-only"> {what} by {node.authorName}</span>
              </button>
              <button
                ref={deleteRef}
                type="button"
                className={quietDeleteButton}
                disabled={deleting}
                aria-expanded={mode === "confirm"}
                aria-controls={mode === "confirm" ? `${id}-confirm` : undefined}
                onClick={() => (mode === "confirm" ? back("delete") : setMode("confirm"))}
              >
                <FaTrash aria-hidden />
                Delete<span className="sr-only"> {what} by {node.authorName}</span>
              </button>
            </>
          )}
        </div>
      )}

      {mode === "reply" && (
        <div className="mt-2">
          <PlainTextForm
            id={`${id}-reply`}
            label={`Reply to ${node.authorName}`}
            hideLabel
            placeholder={`Reply to ${node.authorName}`}
            submitLabel="Post reply"
            busyLabel="Posting…"
            busy={write.busy === `reply:${node._id}`}
            disabled={busy}
            emptyMessage="Write your reply first."
            autoFocus
            onSubmit={async (text) => {
              if (await write.run(`reply:${node._id}`, () => addFollowup(cid, pid, text, node._id))) {
                announce("Reply posted.");
                back("reply");
              }
              return false;
            }}
            onCancel={() => back("reply")}
          />
        </div>
      )}

      {mode === "confirm" && (
        <ConfirmInline
          id={`${id}-confirm`}
          confirmLabel={`Delete ${what}`}
          busyLabel="Deleting…"
          busy={deleting}
          disabled={busy}
          error={error}
          onConfirm={() => void remove()}
          onCancel={() => back("delete")}
        >
          Delete this {what} and every reply under it?
          {replyCount > 0 && ` Its ${replyCount} ${replyCount === 1 ? "reply" : "replies"} will be deleted too.`} This
          can&apos;t be undone.
        </ConfirmInline>
      )}

      {node.replies.length > 0 && (
        <ul
          aria-label={`Replies to ${node.authorName}`}
          className={
            "m-0 mt-3 flex list-none flex-col gap-3 p-0 " +
            (depth < MAX_INDENT ? "ml-1 border-0 border-l-2 border-solid border-neutral-200 pl-3 sm:ml-2 sm:pl-4" : "")
          }
        >
          {node.replies.map((reply) => (
            <li key={reply._id} className="min-w-0">
              <FollowupItem
                {...shared}
                node={reply}
                depth={depth + 1}
                parentName={node.authorName}
                onRemoved={() => replyRef.current?.focus()}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
