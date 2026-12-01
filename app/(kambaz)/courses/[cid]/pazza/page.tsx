// Q&A tab (the default). Placeholder until the post list and post view land.
export default function PazzaQA() {
  return (
    <div id="wd-pazza-qa" className="flex flex-col gap-3 md:flex-row">
      <aside
        id="wd-pazza-sidebar"
        className="w-full shrink-0 rounded border border-dashed border-neutral-300 bg-white p-3 md:w-72"
      >
        <h4 className="mb-1 font-semibold">Posts</h4>
        <p className="text-sm text-neutral-500">The post list, search and folders will appear here.</p>
      </aside>
      <section
        id="wd-pazza-main"
        className="min-h-[16rem] min-w-0 flex-1 rounded border border-dashed border-neutral-300 bg-white p-3"
      >
        <h4 className="mb-1 font-semibold">Class at a glance</h4>
        <p className="text-sm text-neutral-500">Select a post to read it here. Class stats will show when nothing is selected.</p>
      </section>
    </div>
  );
}
