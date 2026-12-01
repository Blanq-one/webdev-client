// Only same-site paths are allowed as a post-login destination, so a crafted
// ?next=https://evil.example link can't bounce someone off the site.
export function safeNextPath(value: string | string[] | null | undefined): string | null {
  const path = Array.isArray(value) ? value[0] : value;
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return null;
  return path;
}

export const signinPathFor = (returnTo: string) =>
  `/account/signin?next=${encodeURIComponent(returnTo)}`;
