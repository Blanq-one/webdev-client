import { ReactNode } from "react";
import FacultyOnly from "./FacultyOnly";

export default async function ManageLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ cid: string }>;
}>) {
  const { cid } = await params;
  return <FacultyOnly cid={cid}>{children}</FacultyOnly>;
}
