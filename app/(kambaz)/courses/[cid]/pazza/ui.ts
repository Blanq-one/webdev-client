// Control styles shared by the Pazza pages. No Tailwind preflight is loaded, so
// buttons and inputs reset their browser borders and backgrounds here.
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600";
const control =
  "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded text-sm font-medium no-underline " +
  "disabled:cursor-not-allowed disabled:opacity-60 " +
  focusRing;
const button = `${control} px-4`;
const icon = `${control} w-10`; // square, for icon-only buttons (give them an aria-label)

const primary = "border-0 bg-red-600 text-white hover:bg-red-700 disabled:hover:bg-red-600";
const outline = "border border-solid border-neutral-300 bg-white hover:bg-neutral-100 disabled:hover:bg-white";

export const primaryButton = `${button} ${primary}`;
const outlined = `${button} ${outline}`;
export const secondaryButton = `${outlined} text-neutral-800`;
export const deleteButton = `${outlined} text-red-700`;
export const dangerButton = `${button} border-0 bg-red-700 text-white hover:bg-red-800 disabled:hover:bg-red-700`;
export const primaryIconButton = `${icon} ${primary}`;
export const iconButton = `${icon} ${outline} text-neutral-700`;
// Low-key actions in a row (Reply, Edit, Delete under an answer or follow-up).
export const quietButton =
  `${control} px-2 border-0 bg-transparent text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 ` +
  "disabled:hover:bg-transparent";
export const quietDeleteButton = `${control} px-2 border-0 bg-transparent text-red-700 hover:bg-red-50 disabled:hover:bg-transparent`;

export const textArea = (invalid: boolean) =>
  "block min-h-24 w-full min-w-0 resize-y rounded border border-solid bg-white px-3 py-2 text-sm leading-normal " +
  "disabled:cursor-not-allowed disabled:bg-neutral-100 " +
  (invalid ? "border-red-600 " : "border-neutral-300 ") +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-600";

export const textInput = (invalid: boolean) =>
  "min-h-10 w-full min-w-0 rounded border border-solid bg-white px-3 text-sm read-only:bg-neutral-50 " +
  "disabled:cursor-not-allowed disabled:bg-neutral-100 " +
  (invalid ? "border-red-600 " : "border-neutral-300 ") +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-600";

export const linkClass = `rounded text-sm text-red-600 no-underline hover:text-red-800 hover:underline ${focusRing}`;

export const errorText = "m-0 mt-1 text-sm break-words text-red-700";

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong.");
