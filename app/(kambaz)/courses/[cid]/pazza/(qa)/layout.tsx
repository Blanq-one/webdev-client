import { ReactNode } from "react";
import QAWorkspace from "./QAWorkspace";

// The Q&A home and the post route share this layout, so the sidebar (its list,
// search and scroll position) stays put while you move between posts.
// New Post and Manage Class sit outside the (qa) group and don't get it.
export default async function QALayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ cid: string }>;
}>) {
  const { cid } = await params;
  return <QAWorkspace cid={cid}>{children}</QAWorkspace>;
}
