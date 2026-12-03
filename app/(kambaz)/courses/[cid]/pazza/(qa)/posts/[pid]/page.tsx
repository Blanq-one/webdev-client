import { getCourseMembers } from "../../../members";
import PostViewer from "./PostViewer";

// An open post. The sidebar comes from the (qa) layout. Opening it fetches
// GET /posts/:pid, which records a view (once per person) and marks it read.
// The roster is read here on the server so only id, name and role reach the
// viewer (for role badges and a private post's recipients).
export default async function PostPage({ params }: { params: Promise<{ cid: string; pid: string }> }) {
  const { cid, pid } = await params;
  // Keyed by post, so a half-written answer or reply never carries over to the next post.
  return <PostViewer key={`${cid}/${pid}`} cid={cid} pid={pid} members={getCourseMembers(cid)} />;
}
