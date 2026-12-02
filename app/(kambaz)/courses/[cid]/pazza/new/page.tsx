import { getCourseMembers } from "../members";
import NewPostForm from "./NewPostForm";

// New Post, for everyone enrolled (the Pazza shell checks that first).
// The roster is read here on the server so only id, name and role reach the form.
export default async function NewPost({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  return <NewPostForm cid={cid} members={getCourseMembers(cid)} />;
}
