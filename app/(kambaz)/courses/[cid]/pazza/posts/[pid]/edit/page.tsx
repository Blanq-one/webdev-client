import { getCourseMembers } from "../../../members";
import EditPost from "./EditPost";

// Edit Post: the New Post form, prefilled. Outside the (qa) group like New
// Post, so it has no sidebar. The roster is read here on the server so only
// id, name and role reach the form.
export default async function EditPostPage({ params }: { params: Promise<{ cid: string; pid: string }> }) {
  const { cid, pid } = await params;
  return <EditPost cid={cid} pid={pid} members={getCourseMembers(cid)} />;
}
