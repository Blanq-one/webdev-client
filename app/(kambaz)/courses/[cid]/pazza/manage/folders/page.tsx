import FolderManager from "./FolderManager";

// Manage Folders (Faculty only: the manage layout's FacultyOnly guard keeps
// others out, and the server rejects their writes with 403 regardless).
export default async function ManageFolders({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  return <FolderManager cid={cid} />;
}
