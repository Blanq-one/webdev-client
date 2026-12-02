import DOMPurify from "dompurify";

// Post details (and later answers and followups) are stored as raw HTML, so
// anything that renders them must pass them through sanitizeHtml first.
// Only what the Pazza editor can produce survives; scripts, event handlers,
// styles and javascript: URLs are removed.

const ALLOWED_TAGS = [
  "p", "br", "strong", "b", "em", "i", "u", "s", "code", "pre",
  "ul", "ol", "li", "a", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "hr",
];
const ALLOWED_ATTR = ["href", "start"];

type Purifier = typeof DOMPurify;
let purifier: Purifier | null = null;

function getPurifier(): Purifier | null {
  if (purifier) return purifier;
  if (typeof window === "undefined") return null;
  const instance = DOMPurify(window); // own instance, so the hook below stays local
  if (!instance.isSupported) return null;
  // Links open in a new tab without giving that page a handle on this one.
  instance.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.hasAttribute("href")) {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer nofollow");
    }
  });
  purifier = instance;
  return purifier;
}

export function sanitizeHtml(html: string): string {
  const instance = getPurifier();
  // Without a DOM (server render) DOMPurify can't clean anything, and would hand
  // back the input untouched. Render nothing instead; the client fills it in.
  if (!instance) return "";
  return instance.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR, ALLOW_DATA_ATTR: false });
}
