"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FaPen, FaTrash } from "react-icons/fa6";
import { useAccountStore } from "../../../../../../store/accountStore";
import { usePazzaPostStore, type PazzaAnswer } from "../../../../../../store/pazzaPostStore";
import ConfirmInline from "../../../ConfirmInline";
import type { CourseMember } from "../../../members";
import { canModify } from "../../../permissions";
import { formatFullTime, formatListTime } from "../../../postTime";
import RichTextEditor, { type RichTextChange, type RichTextEditorHandle } from "../../../RichTextEditor";
import SafeHtml from "../../../SafeHtml";
import type { SectionWrite } from "../../../useSectionWrite";
import { errorMessage, errorText, primaryButton, quietButton, quietDeleteButton, secondaryButton } from "../../../ui";
import { RoleBadge, wasEdited } from "../../PostBadges";

type Mode = "view" | "edit" | "confirm";

// One answer: who wrote it, when, the content (sanitized), and Edit / Delete
// for its author and Faculty. Editing swaps the content for the editor.
export default function AnswerItem({
  cid,
  pid,
  answer,
  member,
  now,
  write,
  announce,
  onDeleted,
}: {
  cid: string;
  pid: string;
  answer: PazzaAnswer;
  member: CourseMember | undefined;
  now: number;
  write: SectionWrite;
  announce: (message: string) => void;
  onDeleted: () => void; // moves focus somewhere that still exists
}) {
  const currentUser = useAccountStore((state) => state.currentUser);
  const editAnswer = usePazzaPostStore((state) => state.editAnswer);
  const deleteAnswer = usePazzaPostStore((state) => state.deleteAnswer);

  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState<RichTextChange>({ html: answer.content, isEmpty: false });
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<RichTextEditorHandle>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  // A button to focus once the next render is on screen (it may not exist yet).
  const focusNext = useRef<"edit" | "delete" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    (target === "edit" ? editRef : deleteRef).current?.focus();
  });

  const id = `wd-pazza-answer-${answer._id}`;
  const mayModify = canModify(currentUser, answer);
  const busy = write.busy !== null;
  const saving = write.busy === `edit:${answer._id}`;
  const deleting = write.busy === `delete:${answer._id}`;

  const back = (to: "edit" | "delete") => {
    focusNext.current = to;
    setMode("view");
    setError(null);
  };

  const startEdit = () => {
    setDraft({ html: answer.content, isEmpty: false });
    setError(null);
    setMode("edit");
  };

  const save = async () => {
    if (draft.isEmpty) {
      flushSync(() => setError("An answer can't be empty."));
      editorRef.current?.focus();
      return;
    }
    if (draft.html === answer.content) return back("edit"); // nothing changed
    setError(null);
    try {
      if (await write.run(`edit:${answer._id}`, () => editAnswer(cid, pid, answer._id, draft.html))) {
        announce("Answer saved.");
        back("edit");
      }
    } catch (err) {
      setError(`Your changes weren't saved: ${errorMessage(err)}`); // the editor keeps them
    }
  };

  const remove = async () => {
    setError(null);
    try {
      if (await write.run(`delete:${answer._id}`, () => deleteAnswer(cid, pid, answer._id))) {
        announce("Answer deleted.");
        onDeleted();
      }
    } catch (err) {
      setError(`The answer wasn't deleted: ${errorMessage(err)}`);
    }
  };

  return (
    <li id={id} className="border-0 border-t border-solid border-neutral-200 py-3 first:border-t-0">
      <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-600">
        <span className="font-medium break-words text-neutral-900">{answer.authorName}</span>
        <RoleBadge role={member?.role} kind={answer.kind} />
        <time dateTime={answer.createdAt} title={formatFullTime(answer.createdAt)} className="text-xs">
          {formatListTime(answer.createdAt, now)}
        </time>
        {wasEdited(answer) && (
          <span className="text-xs text-neutral-500" title={`Edited ${formatFullTime(answer.updatedAt)}`}>
            (edited)
          </span>
        )}
      </p>

      {mode === "edit" ? (
        <div className="mt-2">
          <span id={`${id}-edit-label`} className="sr-only">
            Edit answer by {answer.authorName}
          </span>
          <RichTextEditor
            ref={editorRef}
            id={`${id}-editor`}
            labelId={`${id}-edit-label`}
            describedBy={`${id}-error`}
            invalid={Boolean(error) && draft.isEmpty}
            required
            compact
            disabled={saving}
            initialHtml={answer.content}
            placeholder="Write your answer."
            onChange={(change) => {
              setDraft(change);
              if (!change.isEmpty && error) setError(null);
            }}
          />
          {error && (
            <p id={`${id}-error`} role="alert" className={errorText}>
              {error}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={primaryButton} disabled={busy} onClick={() => void save()}>
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" className={secondaryButton} disabled={saving} onClick={() => back("edit")}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <SafeHtml html={answer.content} className="mt-2 min-w-0 text-sm text-neutral-900" />
      )}

      {mayModify && mode !== "edit" && (
        <div className="mt-1 flex flex-wrap gap-1">
          <button ref={editRef} type="button" className={quietButton} onClick={startEdit}>
            <FaPen aria-hidden />
            Edit<span className="sr-only"> answer by {answer.authorName}</span>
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
            Delete<span className="sr-only"> answer by {answer.authorName}</span>
          </button>
        </div>
      )}

      {mode === "confirm" && (
        <ConfirmInline
          id={`${id}-confirm`}
          confirmLabel="Delete answer"
          busyLabel="Deleting…"
          busy={deleting}
          disabled={busy}
          error={error}
          onConfirm={() => void remove()}
          onCancel={() => back("delete")}
        >
          Delete this answer? This can&apos;t be undone.
        </ConfirmInline>
      )}
    </li>
  );
}
