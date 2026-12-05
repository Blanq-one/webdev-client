"use client";
import { useMemo, useRef, useState } from "react";
import { FaXmark } from "react-icons/fa6";
import type { CourseMember } from "../members";
import { errorText, textInput } from "../ui";

export const RECIPIENT_SEARCH_ID = "wd-pazza-recipient-search";
const OPTIONS_ID = "wd-pazza-recipient-options";
const COUNT_ID = "wd-pazza-recipient-count";

const roleLabel: Record<string, string> = { FACULTY: "Faculty", TA: "TA", STUDENT: "Student" };

// Search box + checkbox list of people enrolled in the course (names shown,
// ids sent), with the chosen ones as removable chips above it.
export default function RecipientPicker({
  members,
  selected,
  onChange,
  error,
  errorId,
}: {
  members: CourseMember[]; // already excludes the current user
  selected: string[];
  onChange: (ids: string[]) => void;
  error?: string;
  errorId: string;
}) {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const byId = useMemo(() => new Map(members.map((m) => [m._id, m])), [members]);

  // Instructors first, then everyone else, each group alphabetical.
  const ordered = useMemo(() => {
    const byName = (a: CourseMember, b: CourseMember) => a.name.localeCompare(b.name);
    return [
      ...members.filter((m) => m.role === "FACULTY").sort(byName),
      ...members.filter((m) => m.role !== "FACULTY").sort(byName),
    ];
  }, [members]);

  const q = query.trim().toLowerCase();
  const matches = q
    ? ordered.filter((m) => m.name.toLowerCase().includes(q) || (roleLabel[m.role] ?? m.role).toLowerCase().includes(q))
    : ordered;
  const chosen = selected.map((id) => byId.get(id)).filter((m): m is CourseMember => m !== undefined);

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const remove = (id: string) => {
    onChange(selected.filter((x) => x !== id));
    searchRef.current?.focus(); // the chip (and its button) is gone
  };

  if (members.length === 0) {
    return (
      <p className="m-0 rounded border border-solid border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-600">
        No one else is enrolled in this course, so there&apos;s nobody to choose. Post to the entire class instead.
        {error && (
          <span id={errorId} className="mt-1 block text-red-700">
            {error}
          </span>
        )}
      </p>
    );
  }

  return (
    <div id="wd-pazza-recipients" className="min-w-0 rounded border border-solid border-neutral-200 bg-neutral-50 p-3">
      {chosen.length > 0 && (
        <ul aria-label="Selected people" className="m-0 mb-3 flex list-none flex-wrap gap-2 p-0">
          {chosen.map((m) => (
            <li
              key={m._id}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-solid border-red-200 bg-white py-1 pl-3 pr-1 text-sm text-neutral-900"
            >
              <span className="min-w-0 break-words">{m.name}</span>
              <button
                type="button"
                aria-label={`Remove ${m.name}`}
                onClick={() => remove(m._id)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-neutral-600 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-red-600"
              >
                <FaXmark aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <label htmlFor={RECIPIENT_SEARCH_ID} className="mb-1 block text-sm font-semibold text-neutral-800">
        Search people
      </label>
      <input
        ref={searchRef}
        id={RECIPIENT_SEARCH_ID}
        type="search"
        autoComplete="off"
        placeholder="Type a name or role"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          // Enter picks the first match instead of submitting the post.
          if (e.key !== "Enter") return;
          e.preventDefault();
          const first = matches.find((m) => !selected.includes(m._id));
          if (q && first) {
            onChange([...selected, first._id]);
            setQuery("");
          }
        }}
        aria-controls={OPTIONS_ID}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${COUNT_ID}${error ? ` ${errorId}` : ""}`}
        className={textInput(Boolean(error))}
      />
      {error && (
        <p id={errorId} className={errorText}>
          {error}
        </p>
      )}
      <p id={COUNT_ID} aria-live="polite" className="m-0 mt-1 text-xs text-neutral-500">
        {selected.length === 0 ? "No one selected yet" : `${selected.length} selected`}
      </p>

      <div
        id={OPTIONS_ID}
        role="group"
        aria-label="People in this course"
        className="mt-2 max-h-56 overflow-y-auto rounded border border-solid border-neutral-200 bg-white"
      >
        {matches.length === 0 ? (
          <p className="m-0 px-3 py-3 text-sm text-neutral-500">No one matches “{query.trim()}”.</p>
        ) : (
          <div className="p-1">
            {[
              { label: "Instructors", people: matches.filter((m) => m.role === "FACULTY") },
              { label: "Students and TAs", people: matches.filter((m) => m.role !== "FACULTY") },
            ]
              .filter((g) => g.people.length > 0)
              .map((g) => (
                <div key={g.label} role="group" aria-label={g.label}>
                  <p aria-hidden className="m-0 px-2 pt-2 pb-1 text-xs font-semibold tracking-wide text-neutral-500 uppercase">
                    {g.label}
                  </p>
                  <ul className="m-0 list-none p-0">
                    {g.people.map((m) => {
                      const inputId = `wd-pazza-recipient-${m._id}`;
                      return (
                        <li key={m._id}>
                          <label
                            htmlFor={inputId}
                            className="flex min-h-10 cursor-pointer items-center gap-3 rounded px-2 text-sm hover:bg-neutral-100"
                          >
                            <input
                              id={inputId}
                              type="checkbox"
                              checked={selected.includes(m._id)}
                              onChange={() => toggle(m._id)}
                              className="h-4 w-4 shrink-0 accent-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                            />
                            <span className="min-w-0 flex-1 break-words text-neutral-900">{m.name}</span>
                            <span className="shrink-0 text-xs text-neutral-500">{roleLabel[m.role] ?? m.role}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
