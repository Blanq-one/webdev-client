import ClassAtAGlance from "./ClassAtAGlance";

// Q&A home: the post list is in the sidebar (see layout); with no post open,
// the right pane shows Class at a glance.
export default async function PazzaQA({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  return <ClassAtAGlance cid={cid} />;
}
