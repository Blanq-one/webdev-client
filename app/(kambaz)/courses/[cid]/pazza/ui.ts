// Control styles shared by the Pazza pages. No Tailwind preflight is loaded, so
// buttons and inputs reset their browser borders and backgrounds here.
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600";
const button =
  "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded px-4 text-sm font-medium no-underline " +
  "disabled:cursor-not-allowed disabled:opacity-60 " +
  focusRing;

export const primaryButton = `${button} border-0 bg-red-600 text-white hover:bg-red-700 disabled:hover:bg-red-600`;
const outlined = `${button} border border-solid border-neutral-300 bg-white hover:bg-neutral-100 disabled:hover:bg-white`;
export const secondaryButton = `${outlined} text-neutral-800`;
export const deleteButton = `${outlined} text-red-700`;
export const dangerButton = `${button} border-0 bg-red-700 text-white hover:bg-red-800 disabled:hover:bg-red-700`;

export const textInput = (invalid: boolean) =>
  "min-h-10 w-full min-w-0 rounded border border-solid bg-white px-3 text-sm read-only:bg-neutral-50 " +
  "disabled:cursor-not-allowed disabled:bg-neutral-100 " +
  (invalid ? "border-red-600 " : "border-neutral-300 ") +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-600";

export const linkClass = `rounded text-sm text-red-600 no-underline hover:text-red-800 hover:underline ${focusRing}`;

export const errorText = "m-0 mt-1 text-sm break-words text-red-700";

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong.");
