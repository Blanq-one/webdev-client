"use client";
import { KeyboardEvent, Ref, useEffect, useId, useRef, useState } from "react";
import { FaChevronDown, FaPen, FaTrash } from "react-icons/fa6";

const itemClass =
  "flex min-h-11 w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3 text-left text-sm " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60";

// An "Actions" dropdown with Edit and Delete (the menu button pattern).
// Opens with click, Enter, Space or ArrowDown; arrow keys, Home and End move
// between items; Escape closes and returns focus to the button; Tab or a
// click outside closes it. `label` names what it acts on, for screen readers
// ("post", "answer by Sam"). `ref` is the button, so callers can return focus
// to it when something it opened (an inline confirm) goes away.
export default function ActionsMenu({
  label,
  onEdit,
  onDelete,
  disabled,
  ref,
}: {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
  disabled?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusOnOpen = useRef<"first" | "last">("first");
  const menuId = useId();
  const buttonId = useId();

  const setButton = (el: HTMLButtonElement | null) => {
    buttonRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

  useEffect(() => {
    if (!open) return;
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => !!el);
    (focusOnOpen.current === "last" ? items[items.length - 1] : items[0])?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  const onButtonKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      focusOnOpen.current = e.key === "ArrowUp" ? "last" : "first";
      setOpen(true);
    }
  };

  const onMenuKeyDown = (e: KeyboardEvent) => {
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => !!el);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = (to: number) => {
      e.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") move(index + 1);
    else if (e.key === "ArrowUp") move(index - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(items.length - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if (e.key === "Tab") setOpen(false);
  };

  const choose = (action: () => void) => {
    setOpen(false); // the action decides where focus goes next
    action();
  };

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        ref={setButton}
        type="button"
        id={buttonId}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => {
          focusOnOpen.current = "first";
          setOpen((o) => !o);
        }}
        onKeyDown={onButtonKeyDown}
        className={
          "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded border border-solid border-neutral-300 " +
          "bg-white px-3 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60 " +
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        }
      >
        Actions<span className="sr-only"> for {label}</span>
        <FaChevronDown aria-hidden className={"text-xs transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-labelledby={buttonId}
          onKeyDown={onMenuKeyDown}
          className="absolute top-full right-0 z-20 mt-1 w-44 overflow-hidden rounded border border-solid border-neutral-300 bg-white py-1 shadow-lg"
        >
          <button
            ref={(el) => {
              itemRefs.current[0] = el;
            }}
            type="button"
            role="menuitem"
            className={`${itemClass} text-neutral-800 hover:bg-neutral-100`}
            onClick={() => choose(onEdit)}
          >
            <FaPen aria-hidden />
            Edit
          </button>
          <button
            ref={(el) => {
              itemRefs.current[1] = el;
            }}
            type="button"
            role="menuitem"
            className={`${itemClass} text-red-700 hover:bg-red-50`}
            onClick={() => choose(onDelete)}
          >
            <FaTrash aria-hidden />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
