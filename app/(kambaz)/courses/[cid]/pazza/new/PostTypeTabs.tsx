"use client";
import { KeyboardEvent, useRef } from "react";
import type { PostType } from "../client";

const TYPES: { value: PostType; label: string }[] = [
  { value: "question", label: "Question" },
  { value: "note", label: "Note" },
];

export const tabId = (type: PostType) => `wd-pazza-post-type-${type}`;

const tabClass = (selected: boolean) =>
  "min-h-10 cursor-pointer whitespace-nowrap border-0 border-b-2 border-solid bg-transparent px-4 text-sm " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-600 " +
  (selected ? "border-red-600 font-semibold text-neutral-900" : "border-transparent text-neutral-600 hover:text-neutral-900");

// ARIA tabs: one Tab stop, arrow keys (and Home/End) switch and select.
export default function PostTypeTabs({
  value,
  onChange,
  panelId,
  labelledBy,
}: {
  value: PostType;
  onChange: (type: PostType) => void;
  panelId: string;
  labelledBy?: string; // id of a visible label; falls back to aria-label
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = (e: KeyboardEvent) => {
    const index = TYPES.findIndex((t) => t.value === value);
    const last = TYPES.length - 1;
    const next =
      e.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    onChange(TYPES[next].value);
    refs.current[TYPES[next].value]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : "Post type"}
      onKeyDown={onKeyDown}
      className="flex border-0 border-b border-solid border-neutral-200"
    >
      {TYPES.map((t) => {
        const selected = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[t.value] = el;
            }}
            type="button"
            role="tab"
            id={tabId(t.value)}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.value)}
            className={tabClass(selected)}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
