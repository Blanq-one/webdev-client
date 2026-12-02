import { api, isApiError } from "../../../../lib/api";

export interface PazzaStats {
  totalPosts: number;
  unreadCount: number;
  unansweredCount: number;
  studentResponseCount: number;
  instructorResponseCount: number;
  enrolledCount: number;
}

const pazzaPath = (cid: string, path: string) => `/api/courses/${encodeURIComponent(cid)}/pazza${path}`;

// Read-only call the shell uses to find out whether you can open this course's
// Pazza: 401 signed out, 403 not enrolled, 404 unknown course.
export const fetchPazzaStats = (cid: string) => api.get<PazzaStats>(pazzaPath(cid, "/stats"));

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
