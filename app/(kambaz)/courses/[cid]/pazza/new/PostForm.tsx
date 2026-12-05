"use client";
import { useRouter } from "next/navigation";
import { FormEvent, KeyboardEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { isApiError } from "../../../../../lib/api";
import { isFaculty } from "../../../../account/roles";
import { useAccountStore } from "../../../../store/accountStore";
import { usePazzaFlashStore } from "../../../../store/pazzaFlashStore";
import { usePazzaFoldersStore } from "../../../../store/pazzaFoldersStore";
import { usePazzaPostStore } from "../../../../store/pazzaPostStore";
import { usePazzaPostsStore } from "../../../../store/pazzaPostsStore";
import { usePazzaStatsStore } from "../../../../store/pazzaStatsStore";
import {
  createPost,
  SUMMARY_MAX_LENGTH,
  type PazzaPost,
  type PostAudience,
  type PostType,
  type PostUpdate,
} from "../client";
import type { CourseMember } from "../members";
import RichTextEditor, { type RichTextChange, type RichTextEditorHandle } from "../RichTextEditor";
import SafeHtml from "../SafeHtml";
import { dangerButton, errorText, primaryButton, secondaryButton, textInput } from "../ui";
import FolderPicker, { FOLDERS_FIELDSET_ID } from "./FolderPicker";
import PostTypeTabs, { tabId } from "./PostTypeTabs";
import RecipientPicker, { RECIPIENT_SEARCH_ID } from "./RecipientPicker";

type Field = "recipients" | "folders" | "summary" | "details";
type Errors = Partial<Record<Field, string>>;
const FIELD_ORDER: Field[] = ["recipients", "folders", "summary", "details"]; // page order

const ID = {
  typeLabel: "wd-pazza-post-type-label",
  panel: "wd-pazza-post-panel",
  toClass: "wd-pazza-post-to-class",
  toIndividuals: "wd-pazza-post-to-individuals",
  summary: "wd-pazza-post-summary",
  summaryCount: "wd-pazza-post-summary-count",
  detailsLabel: "wd-pazza-post-details-label",
  details: "wd-pazza-post-details",
  error: (field: Field) => `wd-pazza-post-${field}-error`,
};

const sectionLabel = "mb-1 block text-sm font-semibold text-neutral-800";
const radioLabel = "inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-neutral-900";
const radioInput =
  "h-4 w-4 accent-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600";

const TYPE_HINT: Record<PostType, string> = {
  question: "Ask the class or your instructors. Students and instructors can answer.",
  note: "Share an announcement, a resource or a tip. Notes don't expect an answer.",
};

function Required() {
  return (
    <>
      <span aria-hidden className="text-red-600">
        {" "}*
      </span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

// Which field a server 400 is about, from its message (e.g. "summary is required").
const fieldForServerMessage = (message: string): Field | null =>
  /recipient/i.test(message) ? "recipients"
  : /folder/i.test(message) ? "folders"
  : /summary/i.test(message) ? "summary"
  : /details/i.test(message) ? "details"
  : null;

const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

// New Post, and Edit Post when `editing` is given: the same form, prefilled
// from the post, that sends only the fields you changed and then goes back to
// the post (doneHref keeps the list's search and folder).
export default function PostForm({
  cid,
  members,
  editing,
}: {
  cid: string;
  members: CourseMember[];
  editing?: { post: PazzaPost; doneHref: string };
}) {
  const router = useRouter();
  const currentUser = useAccountStore((state) => state.currentUser);
  const showFlash = usePazzaFlashStore((state) => state.show);
  const editPost = usePazzaPostStore((state) => state.editPost);
  const folderList = usePazzaFoldersStore((state) => state.byCourse[cid]?.folders ?? null);
  const loadFolders = usePazzaFoldersStore((state) => state.loadFolders);
  const qaPath = `/courses/${cid}/pazza`;
  const initial = editing?.post;
  const leaveHref = editing?.doneHref ?? qaPath;

  const [type, setType] = useState<PostType>(initial?.type ?? "question");
  const submitLabel = type === "note" ? "Post My Note" : "Post My Question";
  const [postTo, setPostTo] = useState<PostAudience>(initial?.postTo ?? "class");
  const [recipients, setRecipients] = useState<string[]>(initial?.postTo === "individuals" ? initial.recipients : []);
  const [folders, setFolders] = useState<string[]>(initial?.folders ?? []);
  const [summary, setSummary] = useState(initial?.summary ?? "");
  // A saved post always has details (the server requires them).
  const [details, setDetails] = useState<RichTextChange>({ html: initial?.details ?? "", isEmpty: !initial });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<ReactNode>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const submittingRef = useRef(false);
  const publishedRef = useRef(false);
  const editorRef = useRef<RichTextEditorHandle>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  // Recipients to choose from: everyone but the author, who always sees it.
  const authorId = initial?.author ?? currentUser?._id;
  const others = useMemo(() => members.filter((m) => m._id !== authorId), [members, authorId]);
  // Only folders that still exist count (one may have been deleted meanwhile).
  const chosenFolders = folders.filter((id) => folderList?.some((f) => f._id === id));
  const hasFolders = folderList !== null && folderList.length > 0;

  // Editing: what differs from the saved post. Sending all of it would work
  // too, but then saving without changes would still count as an edit.
  const changesFrom = (post: PazzaPost, folderIds: string[]): PostUpdate => {
    const changes: PostUpdate = {};
    if (type !== post.type) changes.type = type;
    if (postTo !== post.postTo) changes.postTo = postTo; // "class" clears the recipients on the server
    if (postTo === "individuals" && (postTo !== post.postTo || !sameIds(recipients, post.recipients))) {
      changes.recipients = recipients;
    }
    if (!sameIds(folderIds, post.folders)) changes.folders = folderIds;
    if (summary.trim() !== post.summary) changes.summary = summary.trim();
    if (details.html !== post.details) changes.details = details.html;
    return changes;
  };
  const dirty = initial
    ? Object.keys(changesFrom(initial, folders)).length > 0
    : summary.trim() !== "" || !details.isEmpty || recipients.length > 0;

  const clearError = (field: Field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const focusField = (field: Field) => {
    if (field === "details") editorRef.current?.focus();
    else if (field === "folders") document.querySelector<HTMLInputElement>(`#${FOLDERS_FIELDSET_ID} input`)?.focus();
    else if (field === "summary") document.getElementById(ID.summary)?.focus();
    else (document.getElementById(RECIPIENT_SEARCH_ID) ?? document.getElementById(ID.toIndividuals))?.focus();
  };

  const validate = (): Errors => {
    const found: Errors = {};
    if (postTo === "individuals" && recipients.length === 0) found.recipients = "Choose at least one person to post to.";
    if (chosenFolders.length === 0) found.folders = "Choose at least one folder.";
    if (!summary.trim()) found.summary = "Enter a summary.";
    if (details.isEmpty) found.details = "Write the details of your post.";
    return found;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    let nextHref = leaveHref; // a new post opens in the Q&A view; an edit goes back where it came from
    if (submittingRef.current || !hasFolders) return;
    setFormError(null);
    setConfirmingDiscard(false);

    const found = validate();
    const first = FIELD_ORDER.find((f) => found[f]);
    if (first) {
      // Render the messages first, so the focused field already announces its error.
      flushSync(() => setErrors(found));
      focusField(first);
      return;
    }
    setErrors({});

    const changes = initial ? changesFrom(initial, chosenFolders) : null;
    if (changes && Object.keys(changes).length === 0) {
      router.push(leaveHref); // nothing changed, so nothing to save
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      if (initial && changes) {
        await editPost(cid, initial._id, changes);
        showFlash("Post updated.", leaveHref.split("?")[0]);
      } else {
        const created = await createPost(cid, {
          type,
          postTo,
          ...(postTo === "individuals" ? { recipients } : {}),
          folders: chosenFolders,
          summary: summary.trim(),
          details: details.html,
        });
        usePazzaStatsStore.getState().invalidateStats(cid); // one more post (and maybe unanswered)
        nextHref = `${qaPath}/posts/${encodeURIComponent(created._id)}`;
        showFlash("Your post was published.", nextHref);
        // Refresh the list now so the new post is already in it (and highlighted) when the page opens.
        void usePazzaPostsStore.getState().loadPosts(cid, { folder: "", q: "" });
      }
      publishedRef.current = true; // no "unsaved changes" warning on the way out
      router.push(nextHref); // stays "Posting…" / "Saving…" until the next page takes over
    } catch (err) {
      // Everything typed stays in the form; only the messages change.
      submittingRef.current = false;
      setSubmitting(false);
      if (isApiError(err, 401)) {
        setFormError(
          <>
            You&apos;ve been signed out, so {initial ? "your changes weren't saved" : "your post wasn't published"}.
            Your text is still here:{" "}
            <a href="/account/signin" target="_blank" rel="noopener" className="font-semibold text-red-800 underline">
              sign in again in a new tab
            </a>
            , then press {initial ? "Save changes" : submitLabel}.
          </>
        );
        return;
      }
      const message = err instanceof Error ? err.message : "Something went wrong.";
      const field = isApiError(err, 400) ? fieldForServerMessage(message) : null;
      if (field) {
        if (field === "folders") void loadFolders(cid); // e.g. a chosen folder was deleted
        flushSync(() => setErrors({ [field]: message }));
        focusField(field);
      } else {
        setFormError(`${initial ? "Your changes weren't saved" : "Your post wasn't published"}: ${message}`);
      }
    }
  };

  // Cancel: leave right away if nothing was typed, otherwise ask first.
  const onCancel = () => {
    if (submittingRef.current) return;
    if (dirty) setConfirmingDiscard(true);
    else router.push(leaveHref);
  };
  const keepEditing = () => {
    setConfirmingDiscard(false);
    cancelRef.current?.focus();
  };
  useEffect(() => {
    if (confirmingDiscard) keepEditingRef.current?.focus();
  }, [confirmingDiscard]);

  // Closing the tab or reloading with unsaved text: the browser's own prompt.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (publishedRef.current) return;
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const describedBy = (field: Field, extra?: string) =>
    [extra, errors[field] ? ID.error(field) : null].filter(Boolean).join(" ") || undefined;
  const fieldError = (field: Field) =>
    errors[field] ? (
      <p id={ID.error(field)} className={errorText}>
        {errors[field]}
      </p>
    ) : null;

  return (
    <form
      id={initial ? "wd-pazza-edit-post" : "wd-pazza-new-post"}
      noValidate
      onSubmit={onSubmit}
      onKeyDown={(e) => {
        // Enter in a field (summary, search, checkbox…) never posts by accident;
        // only the Post button does. The editor isn't an input, so it's unaffected.
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
      className="w-full min-w-0 max-w-3xl rounded border border-solid border-neutral-200 bg-white shadow-sm"
    >
      <div className="px-4 pt-4 sm:px-5">
        <h2 className="m-0 text-lg font-semibold">{initial ? "Edit Post" : "New Post"}</h2>
        <p className="m-0 mt-1 text-xs text-neutral-500">
          Fields marked <span className="text-red-600">*</span> are required.
        </p>
      </div>

      {/* 1. Post type */}
      <div className="px-4 pt-4 sm:px-5">
        <p id={ID.typeLabel} className={sectionLabel + " m-0"}>
          Post type
        </p>
        <PostTypeTabs value={type} onChange={setType} panelId={ID.panel} labelledBy={ID.typeLabel} />
      </div>

      <div role="tabpanel" id={ID.panel} aria-labelledby={tabId(type)} className="flex flex-col gap-6 p-4 sm:p-5">
        <p className="m-0 text-sm text-neutral-600">{TYPE_HINT[type]}</p>

        {/* 2. Post to */}
        <div className="flex flex-col gap-2">
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className={sectionLabel + " p-0"}>
              Post to
              <Required />
            </legend>
            <div className="flex flex-col sm:flex-row sm:gap-6">
              <label htmlFor={ID.toClass} className={radioLabel}>
                <input
                  id={ID.toClass}
                  type="radio"
                  name="postTo"
                  value="class"
                  checked={postTo === "class"}
                  onChange={() => {
                    setPostTo("class");
                    setRecipients([]); // back to the whole class: nobody picked
                    clearError("recipients");
                  }}
                  className={radioInput}
                />
                Entire Class
              </label>
              <label htmlFor={ID.toIndividuals} className={radioLabel}>
                <input
                  id={ID.toIndividuals}
                  type="radio"
                  name="postTo"
                  value="individuals"
                  checked={postTo === "individuals"}
                  onChange={() => setPostTo("individuals")}
                  className={radioInput}
                />
                Select individuals
              </label>
            </div>
          </fieldset>
          {postTo === "individuals" && (
            <RecipientPicker
              members={others}
              selected={recipients}
              onChange={(ids) => {
                setRecipients(ids);
                if (ids.length > 0) clearError("recipients");
              }}
              error={errors.recipients}
              errorId={ID.error("recipients")}
            />
          )}
        </div>

        {/* 3. Folders */}
        <FolderPicker
          cid={cid}
          legend={
            <>
              Select folder(s)
              <Required />
            </>
          }
          selected={folders}
          onChange={(ids) => {
            setFolders(ids);
            if (ids.length > 0) clearError("folders");
          }}
          error={errors.folders}
          errorId={ID.error("folders")}
          canManage={isFaculty(currentUser)}
        />

        {/* 4. Summary */}
        <div>
          <label htmlFor={ID.summary} className={sectionLabel}>
            Summary
            <Required />
          </label>
          <input
            id={ID.summary}
            type="text"
            autoComplete="off"
            maxLength={SUMMARY_MAX_LENGTH}
            placeholder={`One line that sums up your ${type}`}
            value={summary}
            onChange={(e) => {
              setSummary(e.target.value);
              if (e.target.value.trim()) clearError("summary");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") editorRef.current?.focus(); // on to the details
            }}
            aria-required="true"
            aria-invalid={errors.summary ? true : undefined}
            aria-describedby={describedBy("summary", ID.summaryCount)}
            className={textInput(Boolean(errors.summary))}
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">{fieldError("summary")}</div>
            <span
              id={ID.summaryCount}
              className={
                "mt-1 shrink-0 text-xs tabular-nums " +
                (summary.length >= SUMMARY_MAX_LENGTH
                  ? "font-semibold text-red-700"
                  : summary.length >= SUMMARY_MAX_LENGTH - 10
                    ? "text-amber-700"
                    : "text-neutral-500")
              }
            >
              {summary.length} / {SUMMARY_MAX_LENGTH}
            </span>
          </div>
        </div>

        {/* 5. Details */}
        <div className="min-w-0">
          {/* Not a native label (the editor isn't an input); clicking it focuses the editor. */}
          <label id={ID.detailsLabel} onClick={() => editorRef.current?.focus()} className={sectionLabel + " cursor-default"}>
            Details
            <Required />
          </label>
          <RichTextEditor
            ref={editorRef}
            id={ID.details}
            initialHtml={initial?.details}
            labelId={ID.detailsLabel}
            // Fixed reference: Tiptap applies attribute changes in an effect, so a
            // conditional one could lag behind focus. A missing id is ignored.
            describedBy={ID.error("details")}
            invalid={Boolean(errors.details)}
            required
            placeholder={type === "question" ? "Describe your question. Include what you've tried." : "Write your note."}
            onChange={(change) => {
              setDetails(change);
              if (!change.isEmpty) clearError("details");
            }}
          />
          {fieldError("details")}

          <section
            aria-labelledby="wd-pazza-post-preview-heading"
            className="mt-3 min-w-0 rounded border border-dashed border-neutral-300 bg-neutral-50 p-3"
          >
            <h3
              id="wd-pazza-post-preview-heading"
              className="m-0 mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500"
            >
              Preview
            </h3>
            {details.isEmpty ? (
              <p className="m-0 text-sm text-neutral-500">Your formatted details will show here.</p>
            ) : (
              <SafeHtml id="wd-pazza-post-preview" html={details.html} className="text-sm text-neutral-900" />
            )}
          </section>
        </div>

        {formError && (
          <div id="wd-pazza-post-error" role="alert" className="rounded border border-solid border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {formError}
          </div>
        )}

        {/* 6. Buttons */}
        <div className="border-0 border-t border-solid border-neutral-200 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" id="wd-pazza-post-submit" className={primaryButton} disabled={submitting || !hasFolders}>
              {initial ? (submitting ? "Saving…" : "Save changes") : submitting ? "Posting…" : submitLabel}
            </button>
            <button
              ref={cancelRef}
              type="button"
              id="wd-pazza-post-cancel"
              className={secondaryButton}
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
            {folderList !== null && !hasFolders && (
              <span className="text-sm text-neutral-600">You can post once this course has a folder.</span>
            )}
          </div>

          {confirmingDiscard && (
            <div
              role="group"
              aria-labelledby="wd-pazza-discard-text"
              onKeyDown={(e: KeyboardEvent) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  keepEditing();
                }
              }}
              className="mt-3 flex flex-col gap-2 rounded bg-red-50 p-3 sm:flex-row sm:items-center"
            >
              <p id="wd-pazza-discard-text" className="m-0 min-w-0 flex-1 text-sm text-neutral-800">
                {initial
                  ? "Discard your changes? The post stays as it was."
                  : "Discard this post? What you've written will be lost."}
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" id="wd-pazza-discard-post" className={dangerButton} onClick={() => router.push(leaveHref)}>
                  Discard
                </button>
                <button ref={keepEditingRef} type="button" className={secondaryButton} onClick={keepEditing}>
                  Keep editing
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
