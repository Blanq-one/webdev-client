import { api } from "../../../../lib/api";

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
