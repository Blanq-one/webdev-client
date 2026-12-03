import { getCourseMembers } from "../members";
import PostForm from "./PostForm";

// New Post, for everyone enrolled (the Pazza shell checks that first).
// The roster is read here on the server so only id, name and role reach the form.
export default async function NewPost({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  return <PostForm cid={cid} members={getCourseMembers(cid)} />;
}
