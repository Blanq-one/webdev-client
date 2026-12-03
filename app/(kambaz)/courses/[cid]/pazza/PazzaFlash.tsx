"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FaCircleCheck, FaXmark } from "react-icons/fa6";
import { usePazzaFlashStore, type Flash } from "../../../store/pazzaFlashStore";

// Shows the one-time message left by the previous screen (e.g. "Your post was
// published."), on the page it was meant for. It's taken from the store and
// cleared there, so refreshing or coming back later doesn't show it again. It
// lives in the Q&A layout, which stays mounted between the list and a post, so
// it goes away once you move to another page (changing the search or folder
// keeps it).
export default function PazzaFlash() {
  const pathname = usePathname();
  const pending = usePazzaFlashStore((state) => state.flash);
  const [current, setCurrent] = useState<(Flash & { seen: boolean }) | null>(null);

  let flash = current;
  if (pending && pending.id !== flash?.id) flash = { ...pending, seen: false };
  const here = flash !== null && pathname === flash.path;
  if (flash && here && !flash.seen) flash = { ...flash, seen: true };
  if (flash && !here && flash.seen) flash = null; // you've moved on
  if (flash !== current) setCurrent(flash);

  useEffect(() => {
    if (pending) usePazzaFlashStore.getState().clear(pending.id);
  }, [pending]);

  // The live region is always here. Its text is filled a moment after the
  // message appears: a region that shows up with its text already in it (this
  // layout mounting right after New Post) often isn't read out.
  const shown = here ? flash : null;
  const shownId = shown?.id;
  const shownMessage = shown?.message ?? "";
  const [spoken, setSpoken] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSpoken(shownMessage), 100);
    return () => clearTimeout(timer);
  }, [shownId, shownMessage]);

  return (
    <>
      <p role="status" className="sr-only">
        {spoken}
      </p>
      {shown && (
        <div
          id="wd-pazza-flash"
          className="mb-3 flex items-center gap-2 rounded border border-solid border-green-200 bg-green-50 py-1 pl-3 pr-1 text-sm text-green-800"
        >
          <FaCircleCheck aria-hidden className="shrink-0" />
          <span className="min-w-0 flex-1">{shown.message}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setCurrent(null)}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-green-800 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-green-700"
          >
            <FaXmark aria-hidden />
          </button>
        </div>
      )}
    </>
  );
}
