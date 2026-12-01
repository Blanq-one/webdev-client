import { redirect } from "next/navigation";

// Old Piazza placeholder URL; Pazza replaced it.
export default async function Piazza({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  redirect(`/courses/${cid}/pazza`);
}
