"use client";
import { ReactNode, useState } from "react";
import PazzaFlash from "../PazzaFlash";
import PostSidebar from "./PostSidebar";

// Sidebar beside the right pane on wide screens (lg and up), stacked above it
// on narrower ones. Collapsing the sidebar lets the right pane take the space.
export default function QAWorkspace({ cid, children }: { cid: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <>
      <PazzaFlash />
      <div id="wd-pazza-qa" className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <PostSidebar cid={cid} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        <section
          id="wd-pazza-main"
          className="min-h-[16rem] min-w-0 flex-1 rounded border border-solid border-neutral-200 bg-white p-4"
        >
          {children}
        </section>
      </div>
    </>
  );
}
