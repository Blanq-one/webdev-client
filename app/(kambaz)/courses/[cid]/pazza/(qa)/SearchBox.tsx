"use client";
import { useEffect, useRef, useState } from "react";
import { FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import { textInput } from "../ui";
import { MAX_SEARCH_LENGTH } from "./useListParams";

export const SEARCH_INPUT_ID = "wd-pazza-search";
const SEARCH_DEBOUNCE_MS = 300;

// Sends the trimmed text ~300 ms after typing stops (Enter sends it now), and
// never re-sends a value that hasn't changed. `value` is the q in the URL.
export default function SearchBox({ value, onCommit }: { value: string; onCommit: (q: string) => void }) {
  const [input, setInput] = useState(value);
  const [seen, setSeen] = useState(value); // the URL's q at the last render
  // Values this box sent that the URL hasn't caught up with yet.
  const [pending, setPending] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const target = pending.length > 0 ? pending[pending.length - 1] : value;

  // When the URL changes, it's either one of our own sends landing, or a change
  // from elsewhere (Back/Forward, Clear filters) that the box should show.
  if (value !== seen) {
    setSeen(value);
    const ours = pending.indexOf(value);
    if (ours >= 0) {
      setPending(pending.slice(ours + 1));
    } else {
      setPending([]);
      setInput(value);
    }
  }

  useEffect(() => {
    const next = input.trim();
    if (next === target) return;
    const timer = setTimeout(() => {
      setPending((p) => [...p, next]);
      onCommit(next);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [input, target, onCommit]);

  const sendNow = (text: string) => {
    const next = text.trim();
    if (next === target) return;
    setPending((p) => [...p, next]);
    onCommit(next);
  };

  const clear = () => {
    setInput("");
    sendNow("");
    inputRef.current?.focus();
  };

  return (
    <div role="search" className="relative">
      <label htmlFor={SEARCH_INPUT_ID} className="sr-only">
        Search posts
      </label>
      <FaMagnifyingGlass
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-neutral-500"
      />
      <input
        ref={inputRef}
        id={SEARCH_INPUT_ID}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={MAX_SEARCH_LENGTH}
        placeholder="Search posts"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            sendNow(input);
          } else if (e.key === "Escape" && input !== "") {
            e.preventDefault(); // handle it here rather than the browser's own clear
            clear();
          }
        }}
        className={`${textInput(false)} pr-11 pl-9 [&::-webkit-search-cancel-button]:appearance-none`}
      />
      {input !== "" && (
        <button
          type="button"
          id="wd-pazza-search-clear"
          aria-label="Clear search"
          title="Clear search"
          onClick={clear}
          className="absolute top-1/2 right-1 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-red-600"
        >
          <FaXmark aria-hidden />
        </button>
      )}
    </div>
  );
}
