import type { User } from "./client";

// Mirrors webdev-server Kambaz/Users/roles.js: TAs are treated as students.
// The server is the real authority; this only decides what the UI shows.
const INSTRUCTOR_ROLES = new Set<string>(["FACULTY"]);

export const isFaculty = (user: User | null | undefined) => !!user && INSTRUCTOR_ROLES.has(user.role);

export const displayName = (user: User) =>
  [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.username;
