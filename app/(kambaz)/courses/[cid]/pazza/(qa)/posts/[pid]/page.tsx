import PostPlaceholder from "./PostPlaceholder";

// An open post. The sidebar comes from the (qa) layout. Until the real viewer
// exists this shows only what the post list already has, and it never calls
// GET /posts/:pid, because the server counts a view on every fetch.
export default async function PostPage({ params }: { params: Promise<{ cid: string; pid: string }> }) {
  const { cid, pid } = await params;
  return <PostPlaceholder cid={cid} pid={pid} />;
}
