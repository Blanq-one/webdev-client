import Link from "next/link";
import { ReactNode } from "react";

export const primaryAction =
  "inline-block rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white no-underline hover:bg-red-700";
export const secondaryAction =
  "inline-block cursor-pointer rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-800 no-underline hover:bg-neutral-100";

export function PazzaLoading({ label }: { label: string }) {
  return (
    <div id="wd-pazza-loading" role="status" className="flex items-center gap-2 py-10 text-sm text-neutral-600">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-red-600" />
      {label}
    </div>
  );
}

export function PazzaMessage({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div
      id="wd-pazza-message"
      role="alert"
      className="mx-auto my-8 max-w-lg rounded border border-neutral-200 bg-white p-6 text-center shadow-sm"
    >
      <h3 className="mb-2 text-xl font-semibold">{title}</h3>
      <div className="mb-4 text-sm text-neutral-600">{children}</div>
      <div className="flex flex-wrap justify-center gap-2">{actions}</div>
    </div>
  );
}

export function CourseLinks({ cid }: { cid: string }) {
  return (
    <>
      <Link href="/dashboard" id="wd-pazza-dashboard-link" className={primaryAction}>
        Go to Dashboard
      </Link>
      <Link href={`/courses/${cid}/home`} id="wd-pazza-course-link" className={secondaryAction}>
        Back to course
      </Link>
    </>
  );
}
