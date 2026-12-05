import { api, isApiError } from "../../../../lib/api";

// Counted live by the server over the posts this user may see.
export interface PazzaStats {
  totalPosts: number;
  unreadCount: number; // posts you haven't opened (your own never count)
  unansweredCount: number; // questions with no answers (notes don't count)
  studentResponseCount: number; // answers by students and TAs (not follow-ups)
  instructorResponseCount: number; // answers by Faculty (not follow-ups)
  enrolledCount: number; // people enrolled in the course
}

const pazzaPath = (cid: string, path: string) => `/api/courses/${encodeURIComponent(cid)}/pazza${path}`;

// Class at a glance. Also how the shell finds out whether you can open this
// course's Pazza: 401 signed out, 403 not enrolled, 404 unknown course.
export const getStats = (cid: string) => api.get<PazzaStats>(pazzaPath(cid, "/stats"));

// --- Folders. Reading is open to anyone enrolled; writes are Faculty only.
// Failures throw ApiError with the server's message: 400 blank name or bad id,
// 403 not Faculty, 404 folder missing, 409 duplicate name or folder in use.

export interface PazzaFolder {
  _id: string;
  course: string;
  name: string;
}

const folderPath = (cid: string, fid: string) => pazzaPath(cid, `/folders/${encodeURIComponent(fid)}`);

// The first read for a course also seeds its default folders (once, server side).
export const fetchFolders = (cid: string) => api.get<PazzaFolder[]>(pazzaPath(cid, "/folders"));

export const createFolder = (cid: string, name: string) =>
  api.post<PazzaFolder>(pazzaPath(cid, "/folders"), { name });

export const renameFolder = (cid: string, fid: string, name: string) =>
  api.put<PazzaFolder>(folderPath(cid, fid), { name });

export const deleteFolder = async (cid: string, fid: string) => {
  await api.delete(folderPath(cid, fid));
};

// --- Posts. Author and course come from the session and the URL, never the body.

export type PostType = "question" | "note";
export type PostAudience = "class" | "individuals";

export interface NewPostInput {
  type: PostType;
  postTo: PostAudience;
  recipients?: string[]; // user ids; only sent when postTo is "individuals"
  folders: string[]; // folder ids, at least one
  summary: string; // 1–100 characters
  details: string; // HTML from the editor; sanitize before rendering it anywhere
}

// Every post response has these (the list, create, update and the detail).
export interface PazzaPost {
  _id: string;
  course: string;
  author: string;
  authorName: string;
  type: PostType;
  postTo: PostAudience;
  recipients: string[];
  folders: string[];
  summary: string;
  details: string;
  viewCount: number;
  isRead: boolean;
  answered?: boolean;
  createdAt: string;
  updatedAt: string;
}

export const SUMMARY_MAX_LENGTH = 100; // matches the server's limit

// 400 with the server's message when a field is invalid.
export const createPost = (cid: string, input: NewPostInput) =>
  api.post<PazzaPost>(pazzaPath(cid, "/posts"), input);

// One row of the post list. The server sends the whole post (details too);
// these are the fields the list uses.
export interface PostListItem {
  _id: string;
  type: PostType;
  postTo: PostAudience;
  summary: string;
  authorName: string;
  authorRole?: AnswerKind; // "instructor" for Faculty, "student" for everyone else (TAs too)
  snippet?: string; // plain-text preview of the details (never HTML), up to 160 characters
  folders: string[]; // folder ids
  viewCount: number;
  answered: boolean;
  isRead: boolean; // the author's own posts count as read
  createdAt: string; // ISO date
}

// "" means no filter.
export interface PostListFilter {
  folder: string;
  q: string;
}

// Only the posts this user may see, newest first. q matches summary or
// details, case-insensitive. A malformed folder id is a 400.
export function listPosts(cid: string, { folder, q }: Partial<PostListFilter> = {}) {
  const params = new URLSearchParams();
  if (folder) params.set("folder", folder);
  const search = q?.trim();
  if (search) params.set("q", search);
  const query = params.toString();
  return api.get<PostListItem[]>(pazzaPath(cid, `/posts${query ? `?${query}` : ""}`));
}

// --- One post, its answers and its follow-up discussion. Every failure throws
// ApiError with the server's message: 400 invalid input or id, 401 signed out,
// 403 not the author or Faculty, 404 missing or not posted to you.

const postPath = (cid: string, pid: string, path = "") => pazzaPath(cid, `/posts/${encodeURIComponent(pid)}${path}`);

// kind is set by the server from the author's role (Faculty: "instructor",
// everyone else, TAs included: "student"). Never send it.
export type AnswerKind = "student" | "instructor";

export interface PazzaAnswer {
  _id: string;
  post: string;
  author: string;
  authorName: string;
  kind: AnswerKind;
  content: string; // HTML from the editor; render it only through SafeHtml
  createdAt: string;
  updatedAt: string;
}

// A follow-up as the write routes return it (no replies).
export interface PazzaFollowup {
  _id: string;
  post: string;
  author: string;
  authorName: string;
  content: string; // plain text; render it as text, never as HTML
  parent: string | null; // null for the top of a thread
  resolved: boolean; // only meaningful at the top of a thread
  createdAt: string;
  updatedAt: string;
}

export interface FollowupNode extends PazzaFollowup {
  replies: FollowupNode[]; // oldest first
}

export interface PostDetail extends PazzaPost {
  answered: boolean;
  answers: PazzaAnswer[]; // oldest first
  followups: FollowupNode[]; // threads, oldest first
}

// Opening a post: the server records a view (once per user, the author's own
// first open included) and marks it read for you.
export const fetchPost = (cid: string, pid: string) => api.get<PostDetail>(postPath(cid, pid));

// Send only what changed. postTo "class" clears the recipients on the server.
export type PostUpdate = Partial<NewPostInput>;

// The post fields only: no answered, answers or followups.
export const updatePost = (cid: string, pid: string, changes: PostUpdate) =>
  api.put<PazzaPost>(postPath(cid, pid), changes);

// Also deletes its answers and follow-ups.
export const deletePost = async (cid: string, pid: string) => {
  await api.delete(postPath(cid, pid));
};

export const createAnswer = (cid: string, pid: string, content: string) =>
  api.post<PazzaAnswer>(postPath(cid, pid, "/answers"), { content });

export const updateAnswer = (cid: string, pid: string, aid: string, content: string) =>
  api.put<PazzaAnswer>(postPath(cid, pid, `/answers/${encodeURIComponent(aid)}`), { content });

export const deleteAnswer = async (cid: string, pid: string, aid: string) => {
  await api.delete(postPath(cid, pid, `/answers/${encodeURIComponent(aid)}`));
};

const followupPath = (cid: string, pid: string, fid: string, path = "") =>
  postPath(cid, pid, `/followups/${encodeURIComponent(fid)}${path}`);

// parent: the follow-up being replied to (on the same post), or null for a new thread.
export const createFollowup = (cid: string, pid: string, content: string, parent: string | null = null) =>
  api.post<PazzaFollowup>(postPath(cid, pid, "/followups"), parent ? { content, parent } : { content });

export const updateFollowup = (cid: string, pid: string, fid: string, content: string) =>
  api.put<PazzaFollowup>(followupPath(cid, pid, fid), { content });

// Also deletes every reply beneath it.
export const deleteFollowup = async (cid: string, pid: string, fid: string) => {
  await api.delete(followupPath(cid, pid, fid));
};

// Flips resolved on the top of a thread (thread author or Faculty).
export const toggleFollowupResolved = (cid: string, pid: string, fid: string) =>
  api.patch<PazzaFollowup>(followupPath(cid, pid, fid, "/resolved"));

// A delete that fails because posts still use the folder comes back as
// 409 { message, count }. Returns that count, or null for any other error.
export function folderInUseCount(err: unknown): number | null {
  if (!isApiError(err, 409)) return null;
  const { data } = err;
  if (data && typeof data === "object" && "count" in data && typeof data.count === "number") {
    return data.count;
  }
  return null;
}
