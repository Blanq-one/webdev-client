import Link from "next/link";
import { FaRegFolderOpen } from "react-icons/fa6";

// Manage Class tab (Faculty only). Placeholder until the settings pages land.
export default async function ManageClass({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  return (
    <div id="wd-pazza-manage" className="rounded border border-dashed border-neutral-300 bg-white p-4">
      <h4 className="mb-1 font-semibold">Manage Class</h4>
      <p className="mb-3 text-sm text-neutral-500">Class settings will appear here.</p>
      <Link
        href={`/courses/${cid}/pazza/manage/folders`}
        id="wd-pazza-manage-folders-link"
        className="inline-flex items-center gap-2 text-sm text-red-600 no-underline hover:text-red-800"
      >
        <FaRegFolderOpen />
        Manage Folders
      </Link>
    </div>
  );
}
