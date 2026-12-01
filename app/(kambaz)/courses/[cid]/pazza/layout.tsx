import { ReactNode } from "react";
import PazzaShell from "./PazzaShell";

export default async function PazzaLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ cid: string }>;
}>) {
  const { cid } = await params;
  return <PazzaShell cid={cid}>{children}</PazzaShell>;
}
