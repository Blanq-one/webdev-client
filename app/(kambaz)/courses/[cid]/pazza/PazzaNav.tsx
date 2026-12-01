"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PiChatsCircleBold } from "react-icons/pi";
import { useCoursesStore } from "../../../store/coursesStore";
import { isFaculty } from "../../../account/roles";
import type { User } from "../../../account/client";
import UserMenu from "./UserMenu";

const tabClass = (active: boolean) =>
  "whitespace-nowrap border-0 border-b-2 border-solid px-3 py-1.5 text-sm no-underline " +
  (active ? "border-black font-semibold text-black" : "border-transparent text-red-600 hover:text-red-800");

export default function PazzaNav({ cid, user }: { cid: string; user: User }) {
  const pathname = usePathname() ?? "";
  const course = useCoursesStore((state) => state.courses.find((c) => c._id === cid));
  const base = `/courses/${cid}/pazza`;
  const manage = `${base}/manage`;
  const onManage = pathname === manage || pathname.startsWith(`${manage}/`);
  const courseName = course?.name ?? `Course ${cid}`;

  return (
    <header
      id="wd-pazza-nav"
      className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-0 border-b border-solid border-neutral-200 bg-white px-1 pb-1"
    >
      <Link href={base} id="wd-pazza-logo" className="flex items-center gap-1 text-xl font-bold text-red-600 no-underline">
        <PiChatsCircleBold className="text-2xl" />
        pazza
      </Link>
      <span id="wd-pazza-course-name" title={courseName} className="min-w-0 max-w-[16rem] truncate text-sm font-semibold text-neutral-700">
        {courseName}
      </span>
      {/* Tabs drop to their own row on small screens. */}
      <nav aria-label="Pazza" className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
        <Link href={base} id="wd-pazza-qa-tab" aria-current={!onManage ? "page" : undefined} className={tabClass(!onManage)}>
          Q&amp;A
        </Link>
        {isFaculty(user) && (
          <Link href={manage} id="wd-pazza-manage-tab" aria-current={onManage ? "page" : undefined} className={tabClass(onManage)}>
            Manage Class
          </Link>
        )}
      </nav>
      <div className="ml-auto">
        <UserMenu user={user} />
      </div>
    </header>
  );
}
