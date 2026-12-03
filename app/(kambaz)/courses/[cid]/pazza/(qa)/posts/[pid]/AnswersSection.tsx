"use client";
import { FormEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePazzaPostStore, type PostDetail } from "../../../../../../store/pazzaPostStore";
import type { AnswerKind } from "../../../client";
import type { CourseMember } from "../../../members";
import RichTextEditor, { type RichTextChange, type RichTextEditorHandle } from "../../../RichTextEditor";
import { useNow } from "../../../useNow";
import { useSectionWrite, type SectionWrite } from "../../../useSectionWrite";
import { errorMessage, errorText, primaryButton } from "../../../ui";
import AnswerItem from "./AnswerItem";

const TEXT: Record<AnswerKind, { heading: string; empty: string; label: string; placeholder: string }> = {
  student: {
    heading: "Student Answers",
    empty: "No student answers yet.",
    label: "Your answer",
    placeholder: "Answer this for the class. Explain how you got there.",
  },
  instructor: {
    heading: "Instructor Answers",
    empty: "No instructor answer yet.",
    label: "Instructor answer",
    placeholder: "Write the instructor's answer.",
  },
};

// The answers of one kind (student answers include TAs'), and, for whoever
// may write that kind, a composer. Faculty answer as instructors; Students
// and TAs as students. The server decides the kind; this only picks the box.
export default function AnswersSection({
  cid,
  post,
  kind,
  canCompose,
  members,
  announce,
}: {
  cid: string;
  post: PostDetail;
  kind: AnswerKind;
  canCompose: boolean;
  members: Map<string, CourseMember>;
  announce: (message: string) => void;
}) {
  const now = useNow();
  const write = useSectionWrite();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const answers = post.answers.filter((a) => a.kind === kind);
  const text = TEXT[kind];
  const headingId = `wd-pazza-${kind}-answers-heading`;
  const n = answers.length;

  return (
    <section
      id={`wd-pazza-${kind}-answers`}
      aria-labelledby={headingId}
      className={
        "mt-6 min-w-0 rounded border border-solid " +
        (kind === "instructor" ? "border-red-200" : "border-neutral-200")
      }
    >
      <h3
        ref={headingRef}
        id={headingId}
        tabIndex={-1}
        className={
          "m-0 flex items-center gap-2 rounded-t px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-600 " +
          (kind === "instructor" ? "bg-red-50 text-red-900" : "bg-neutral-50 text-neutral-900")
        }
      >
        {text.heading}
        <span className="rounded-full bg-white px-2 text-xs leading-5 font-normal text-neutral-600">
          {n}
          <span className="sr-only">{n === 1 ? " answer" : " answers"}</span>
        </span>
      </h3>

      <div className="px-4 pb-3">
        {n === 0 ? (
          <p className="m-0 pt-3 text-sm text-neutral-500">{text.empty}</p>
        ) : (
          <ul className="m-0 list-none p-0">
            {answers.map((answer) => (
              <AnswerItem
                key={answer._id}
                cid={cid}
                pid={post._id}
                answer={answer}
                member={members.get(answer.author)}
                now={now}
                write={write}
                announce={announce}
                onDeleted={() => headingRef.current?.focus()}
              />
            ))}
          </ul>
        )}

        {canCompose && (
          <AnswerComposer cid={cid} pid={post._id} kind={kind} write={write} announce={announce} />
        )}
      </div>
    </section>
  );
}

function AnswerComposer({
  cid,
  pid,
  kind,
  write,
  announce,
}: {
  cid: string;
  pid: string;
  kind: AnswerKind;
  write: SectionWrite;
  announce: (message: string) => void;
}) {
  const addAnswer = usePazzaPostStore((state) => state.addAnswer);
  const [content, setContent] = useState<RichTextChange>({ html: "", isEmpty: true });
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<RichTextEditorHandle>(null);
  const id = `wd-pazza-${kind}-answer-new`;
  const posting = write.busy === "compose";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (write.busy) return;
    if (content.isEmpty) {
      flushSync(() => setError("Write your answer first."));
      editorRef.current?.focus();
      return;
    }
    setError(null);
    try {
      if (await write.run("compose", () => addAnswer(cid, pid, content.html))) {
        editorRef.current?.clear();
        announce("Answer posted.");
      }
    } catch (err) {
      setError(`Your answer wasn't posted: ${errorMessage(err)}`); // the editor keeps it
    }
  };

  return (
    <form id={id} noValidate onSubmit={submit} className="mt-3 min-w-0 border-0 border-t border-solid border-neutral-200 pt-3">
      {/* Not a native label (the editor isn't an input); clicking it focuses the editor. */}
      <label id={`${id}-label`} onClick={() => editorRef.current?.focus()} className="mb-1 block cursor-default text-sm font-semibold text-neutral-800">
        {TEXT[kind].label}
      </label>
      <RichTextEditor
        ref={editorRef}
        id={`${id}-editor`}
        labelId={`${id}-label`}
        describedBy={`${id}-error`}
        invalid={Boolean(error) && content.isEmpty}
        required
        compact
        disabled={posting}
        placeholder={TEXT[kind].placeholder}
        onChange={(change) => {
          setContent(change);
          if (!change.isEmpty && error) setError(null);
        }}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className={errorText}>
          {error}
        </p>
      )}
      <button type="submit" className={`${primaryButton} mt-2`} disabled={write.busy !== null}>
        {posting ? "Posting…" : "Post answer"}
      </button>
    </form>
  );
}
