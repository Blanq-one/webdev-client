import { ReactNode } from "react";
import FacultyOnly from "./FacultyOnly";
import ManageTabs from "./ManageTabs";

export default async function ManageLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ cid: string }>;
}>) {
  const { cid } = await params;
  return (
    <FacultyOnly cid={cid}>
      <ManageTabs cid={cid} />
      {children}
    </FacultyOnly>
  );
}
