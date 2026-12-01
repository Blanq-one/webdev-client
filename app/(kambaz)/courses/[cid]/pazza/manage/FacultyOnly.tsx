"use client";
import { useRouter } from "next/navigation";
import { ReactNode, useEffect } from "react";
import { useAccountStore } from "../../../../store/accountStore";
import { isFaculty } from "../../../../account/roles";
import { PazzaLoading } from "../PazzaMessage";

// UX only: non-Faculty opening /manage by URL are sent to Q&A. The server
// still rejects their folder writes with 403. The Pazza shell has already
// made sure someone is signed in before this renders.
export default function FacultyOnly({ cid, children }: { cid: string; children: ReactNode }) {
  const router = useRouter();
  const currentUser = useAccountStore((state) => state.currentUser);
  const allowed = isFaculty(currentUser);

  useEffect(() => {
    if (currentUser && !allowed) router.replace(`/courses/${cid}/pazza`);
  }, [currentUser, allowed, cid, router]);

  if (!allowed) return <PazzaLoading label="Redirecting to Q&A…" />;
  return children;
}
