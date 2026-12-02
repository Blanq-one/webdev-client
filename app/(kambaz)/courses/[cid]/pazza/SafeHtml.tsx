"use client";
import { useMemo, useSyncExternalStore } from "react";
import { sanitizeHtml } from "../../../../lib/sanitizeHtml";

const subscribeNever = () => () => {};

// The only way Pazza should put stored HTML on the page. Sanitizing needs a
// DOM, so the server and the hydration pass render an empty box and the
// cleaned HTML appears right after (no hydration mismatch).
export default function SafeHtml({ html, id, className }: { html: string; id?: string; className?: string }) {
  const onClient = useSyncExternalStore(subscribeNever, () => true, () => false);
  const clean = useMemo(() => (onClient ? sanitizeHtml(html) : ""), [html, onClient]);
  return (
    <div
      id={id}
      className={"wd-pazza-rich " + (className ?? "")}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
