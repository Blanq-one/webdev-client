// Q&A home: the post list is in the sidebar (see layout); nothing is open in
// the right pane yet. Class at a glance replaces this placeholder later.
export default function PazzaQA() {
  return (
    <div id="wd-pazza-glance">
      <h3 className="m-0 mb-1 text-base font-semibold text-neutral-900">Class at a glance</h3>
      <p className="m-0 text-sm text-neutral-500">
        Select a post to read it here. Class stats will show when nothing is selected.
      </p>
    </div>
  );
}
