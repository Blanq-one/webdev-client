"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FaCircleCheck, FaXmark } from "react-icons/fa6";
import { usePazzaFlashStore } from "../../../store/pazzaFlashStore";

// Shows the one-time message left by the previous screen (e.g. "Your post was
// published."). It's taken once on mount and cleared from the store, so going
// back to this page later, or refreshing, doesn't show it again. It lives in a
// layout that stays mounted, so it also goes away once you move to another
// page (opening a post), though changing the search or folder keeps it.
export default function PazzaFlash() {
  const pathname = usePathname();
  const [message, setMessage] = useState(() => usePazzaFlashStore.getState().message);
  const [shownOn] = useState(pathname);

  useEffect(() => {
    usePazzaFlashStore.getState().clear();
  }, []);

  if (!message || pathname !== shownOn) return null;
  return (
    <div
      id="wd-pazza-flash"
      role="status"
      className="mb-3 flex items-center gap-2 rounded border border-solid border-green-200 bg-green-50 py-1 pl-3 pr-1 text-sm text-green-800"
    >
      <FaCircleCheck aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1">{message}</span>
      <button
        type="button"
        aria-label="Dismiss message"
        onClick={() => setMessage(null)}
        className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-green-800 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-green-700"
      >
        <FaXmark aria-hidden />
      </button>
    </div>
  );
}
