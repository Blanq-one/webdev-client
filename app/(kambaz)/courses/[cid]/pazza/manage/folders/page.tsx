import Link from "next/link";

// Target of the "Manage Folders" link. Placeholder until folder management lands.
export default async function ManageFolders({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  return (
    <div id="wd-pazza-manage-folders" className="rounded border border-dashed border-neutral-300 bg-white p-4">
      <h4 className="mb-1 font-semibold">Manage Folders</h4>
      <p className="mb-3 text-sm text-neutral-500">Creating, renaming and deleting folders will happen here.</p>
      <Link href={`/courses/${cid}/pazza/manage`} className="text-sm text-red-600 no-underline hover:text-red-800">
        ← Back to Manage Class
      </Link>
    </div>
  );
}
