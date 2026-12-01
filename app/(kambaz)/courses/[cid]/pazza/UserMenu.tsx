"use client";
import { useEffect, useRef, useState } from "react";
import { FaArrowRightFromBracket, FaChevronDown, FaRegCircleUser } from "react-icons/fa6";
import { useAccountStore } from "../../../store/accountStore";
import { displayName } from "../../../account/roles";
import type { User } from "../../../account/client";

const roleLabel: Record<string, string> = { FACULTY: "Faculty", TA: "TA", STUDENT: "Student" };

export default function UserMenu({ user }: { user: User }) {
  const signout = useAccountStore((state) => state.signout);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Clearing the store makes the Pazza shell send you to sign in, with a
  // return link back to this page.
  const onSignout = async () => {
    setSigningOut(true);
    try {
      await signout();
    } catch {
      // The store is cleared even if the server call fails.
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        id="wd-pazza-user-menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex max-w-[12rem] cursor-pointer items-center gap-2 rounded border border-neutral-300 bg-white px-2 py-1 text-sm text-neutral-800 hover:bg-neutral-100"
      >
        <FaRegCircleUser className="shrink-0 text-base text-red-600" />
        <span className="truncate">{displayName(user)}</span>
        <FaChevronDown className="shrink-0 text-xs text-neutral-500" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1 w-48 rounded border border-neutral-200 bg-white py-1 text-sm shadow-lg"
        >
          <div className="border-b border-neutral-100 px-3 py-2">
            <div className="truncate font-medium">{displayName(user)}</div>
            <div className="text-xs text-neutral-500">
              {user.username} · {roleLabel[user.role] ?? user.role}
            </div>
          </div>
          <button
            type="button"
            role="menuitem"
            id="wd-pazza-signout"
            disabled={signingOut}
            onClick={onSignout}
            className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3 py-2 text-left text-sm text-red-600 hover:bg-neutral-100 disabled:opacity-60"
          >
            <FaArrowRightFromBracket />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
