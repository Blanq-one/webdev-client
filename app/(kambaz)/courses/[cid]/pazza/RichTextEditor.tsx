"use client";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { KeyboardEvent, Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { IconType } from "react-icons";
import { BiCodeBlock } from "react-icons/bi";
import { FaBold, FaCode, FaItalic, FaLink, FaListOl, FaListUl, FaUnderline } from "react-icons/fa6";
import { errorText, primaryButton, secondaryButton, textInput } from "./ui";

export interface RichTextEditorHandle {
  focus: () => void;
  clear: () => void; // empties it (and reports the change through onChange)
}

export interface RichTextChange {
  html: string;
  isEmpty: boolean;
}

// Empty means no visible text: "<p></p>", spaces or bare line breaks count as
// empty. Same idea as the server's check, which strips tags and &nbsp;.
export const isEditorEmpty = (editor: Editor) => editor.getText().trim() === "";

type ToolKey = "bold" | "italic" | "underline" | "bulletList" | "orderedList" | "link" | "code" | "codeBlock";

const TOOLS: { key: ToolKey; label: string; icon: IconType; run?: (editor: Editor) => void }[] = [
  { key: "bold", label: "Bold (Ctrl+B)", icon: FaBold, run: (e) => e.chain().focus().toggleBold().run() },
  { key: "italic", label: "Italic (Ctrl+I)", icon: FaItalic, run: (e) => e.chain().focus().toggleItalic().run() },
  { key: "underline", label: "Underline (Ctrl+U)", icon: FaUnderline, run: (e) => e.chain().focus().toggleUnderline().run() },
  { key: "bulletList", label: "Bulleted list", icon: FaListUl, run: (e) => e.chain().focus().toggleBulletList().run() },
  { key: "orderedList", label: "Numbered list", icon: FaListOl, run: (e) => e.chain().focus().toggleOrderedList().run() },
  { key: "link", label: "Link", icon: FaLink }, // opens the link form below the toolbar
  { key: "code", label: "Inline code", icon: FaCode, run: (e) => e.chain().focus().toggleCode().run() },
  { key: "codeBlock", label: "Code block", icon: BiCodeBlock, run: (e) => e.chain().focus().toggleCodeBlock().run() },
];

const toolButton = (active: boolean) =>
  "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-solid text-sm " +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-600 " +
  (active
    ? "border-red-300 bg-red-50 text-red-700"
    : "border-transparent bg-transparent text-neutral-700 hover:bg-neutral-100");

// Bare domains get https://. Only http(s) and mailto links are allowed.
function normalizeUrl(raw: string): string | null {
  const value = raw.trim();
  const withScheme = /^mailto:/i.test(value) || /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export default function RichTextEditor({
  id,
  labelId,
  describedBy,
  invalid = false,
  required = false,
  placeholder,
  initialHtml,
  disabled = false,
  compact = false,
  onChange,
  ref,
}: {
  id: string; // id of the editable area
  labelId: string; // id of the visible label
  describedBy?: string;
  invalid?: boolean;
  required?: boolean;
  placeholder: string;
  initialHtml?: string; // starting content (read once, when the editor is created)
  disabled?: boolean; // read-only, e.g. while saving
  compact?: boolean; // a shorter box, for answers
  onChange: (change: RichTextChange) => void;
  ref?: Ref<RichTextEditorHandle>;
}) {
  // Created once: a new extensions array on every render would make Tiptap
  // reapply its options each time.
  const [extensions] = useState(() => [
    StarterKit.configure({
      heading: { levels: [2, 3] },
      link: { openOnClick: false, autolink: true, linkOnPaste: true, defaultProtocol: "https" },
    }),
    Placeholder.configure({ placeholder }),
  ]);

  const editorProps = useMemo(
    () => ({
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
        "aria-required": required ? "true" : "false",
        "aria-invalid": invalid ? "true" : "false",
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        class: `wd-pazza-rich ${compact ? "min-h-28" : "min-h-40"} px-3 py-2 text-sm`,
      },
    }),
    [id, labelId, describedBy, invalid, required, compact]
  );

  const editor = useEditor({
    immediatelyRender: false, // App Router: render on the client only, avoiding a hydration mismatch
    extensions,
    editorProps,
    content: initialHtml ?? "",
    onUpdate: ({ editor }) => onChange({ html: editor.getHTML(), isEmpty: isEditorEmpty(editor) }),
  });

  useImperativeHandle(
    ref,
    () => ({
      focus: () => editor?.commands.focus(),
      clear: () => editor?.commands.clearContent(true),
    }),
    [editor]
  );

  useEffect(() => {
    if (editor && editor.isEditable === disabled) editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  // Which buttons are "on" for the current selection.
  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? (Object.fromEntries(TOOLS.map((t) => [t.key, editor.isActive(t.key)])) as Record<ToolKey, boolean>)
        : null,
  });

  // Toolbar is one Tab stop; arrow keys move between its buttons.
  const [toolIndex, setToolIndex] = useState(0);
  const toolRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onToolbarKeyDown = (e: KeyboardEvent) => {
    const last = TOOLS.length - 1;
    const next =
      e.key === "ArrowRight" ? (toolIndex === last ? 0 : toolIndex + 1)
      : e.key === "ArrowLeft" ? (toolIndex === 0 ? last : toolIndex - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setToolIndex(next);
    toolRefs.current[next]?.focus();
  };

  // Link form
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");
  const linkInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (linkOpen) linkInputRef.current?.focus();
  }, [linkOpen]);

  const openLink = () => {
    if (!editor) return;
    setLinkUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setLinkError("");
    setLinkOpen(true);
  };
  const closeLink = () => {
    setLinkOpen(false);
    editor?.commands.focus();
  };
  const removeLink = () => {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
  };
  const applyLink = () => {
    if (!editor) return;
    if (!linkUrl.trim()) {
      if (editor.isActive("link")) removeLink();
      else setLinkError("Enter a link address.");
      return;
    }
    const href = normalizeUrl(linkUrl);
    if (!href) {
      setLinkError("Use a web address (https://…) or an email link (mailto:…).");
      return;
    }
    if (editor.state.selection.empty && !editor.isActive("link")) {
      // Nothing selected: insert the address itself as the link text.
      editor.chain().focus().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }
    setLinkOpen(false);
  };

  const linkInputId = `${id}-link-url`;
  const linkErrorId = `${id}-link-error`;

  return (
    <div
      className={
        "wd-pazza-editor min-w-0 rounded border border-solid " +
        (disabled ? "bg-neutral-50 " : "bg-white ") +
        (invalid ? "border-red-600" : "border-neutral-300")
      }
    >
      <div
        role="toolbar"
        aria-label="Text formatting"
        aria-controls={id}
        onKeyDown={onToolbarKeyDown}
        className="flex flex-wrap gap-1 border-0 border-b border-solid border-neutral-200 p-1"
      >
        {TOOLS.map((tool, i) => {
          const Icon = tool.icon;
          const on = Boolean(active?.[tool.key]);
          return (
            <button
              key={tool.key}
              ref={(el) => {
                toolRefs.current[i] = el;
              }}
              type="button"
              tabIndex={i === toolIndex ? 0 : -1}
              aria-label={tool.label}
              title={tool.label}
              aria-pressed={tool.key === "link" ? undefined : on}
              aria-expanded={tool.key === "link" ? linkOpen : undefined}
              disabled={!editor || disabled}
              className={toolButton(on || (tool.key === "link" && linkOpen))}
              // Keep the editor's selection when clicking a button.
              onMouseDown={(e) => e.preventDefault()}
              onFocus={() => setToolIndex(i)}
              onClick={() => {
                if (!editor) return;
                if (tool.key === "link") {
                  if (linkOpen) closeLink();
                  else openLink();
                } else {
                  tool.run?.(editor);
                }
              }}
            >
              <Icon aria-hidden />
            </button>
          );
        })}
      </div>

      {linkOpen && (
        <div role="group" aria-label="Link" className="border-0 border-b border-solid border-neutral-200 bg-neutral-50 p-2">
          <label htmlFor={linkInputId} className="mb-1 block text-xs font-semibold text-neutral-700">
            Link address
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <input
                ref={linkInputRef}
                id={linkInputId}
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://example.com"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  if (linkError) setLinkError("");
                }}
                onKeyDown={(e) => {
                  // This sits inside the post form, so Enter must not submit it.
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyLink();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    closeLink();
                  }
                }}
                aria-invalid={linkError ? true : undefined}
                aria-describedby={linkError ? linkErrorId : undefined}
                className={textInput(Boolean(linkError))}
              />
              {linkError && (
                <p id={linkErrorId} role="alert" className={errorText}>
                  {linkError}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primaryButton} onClick={applyLink}>
                Apply
              </button>
              {active?.link && (
                <button type="button" className={secondaryButton} onClick={removeLink}>
                  Remove link
                </button>
              )}
              <button type="button" className={secondaryButton} onClick={closeLink}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-b focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-red-600">
        {editor ? (
          <EditorContent editor={editor} />
        ) : (
          <div className={`${compact ? "min-h-28" : "min-h-40"} px-3 py-2 text-sm text-neutral-500`}>Loading editor…</div>
        )}
      </div>
    </div>
  );
}
