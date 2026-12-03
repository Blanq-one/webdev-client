import { isFaculty } from "../../../account/roles";
import type { User } from "../../../account/client";

// Mirrors the server's canModify: the author, or Faculty (TAs count as
// students). Only decides which buttons show; the server has the final say.
export const canModify = (user: User | null | undefined, doc: { author: string }) =>
  !!user && (isFaculty(user) || doc.author === user._id);

// A follow-up or answer body counts as empty the way the server sees it: no
// text once anything that looks like a tag is stripped (so "<b></b>" typed
// into a follow-up is empty too).
export const isBlankText = (text: string) =>
  text.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;/gi, " ").trim() === "";
