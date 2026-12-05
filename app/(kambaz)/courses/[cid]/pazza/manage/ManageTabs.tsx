"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabClass = (active: boolean) =>
  "inline-flex min-h-10 items-center whitespace-nowrap border-0 border-b-2 border-solid px-4 text-sm no-underline " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-600 " +
  (active ? "border-red-600 font-semibold text-neutral-900" : "border-transparent text-red-600 hover:text-red-800");

// Sub-tabs inside Manage Class. "Overview" is the way back from Manage Folders.
export default function ManageTabs({ cid }: { cid: string }) {
  const pathname = (usePathname() ?? "").replace(/\/$/, "");
  const base = `/courses/${cid}/pazza/manage`;
  const onFolders = pathname === `${base}/folders` || pathname.startsWith(`${base}/folders/`);
  return (
    <nav aria-label="Manage Class" id="wd-pazza-manage-tabs" className="mb-3 flex gap-1 border-0 border-b border-solid border-neutral-200">
      <Link href={base} id="wd-pazza-manage-overview-tab" aria-current={!onFolders ? "page" : undefined} className={tabClass(!onFolders)}>
        Overview
      </Link>
      <Link href={`${base}/folders`} id="wd-pazza-manage-folders-tab" aria-current={onFolders ? "page" : undefined} className={tabClass(onFolders)}>
        Manage Folders
      </Link>
    </nav>
  );
}
