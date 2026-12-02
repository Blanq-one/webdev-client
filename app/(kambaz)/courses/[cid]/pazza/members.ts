import { getEnrolledUsers } from "../../../database";

export interface CourseMember {
  _id: string;
  name: string;
  role: string;
}

// Who is enrolled in a course, for choosing post recipients. Call it from a
// server component so only these three fields reach the browser.
//
// The server has no course-members endpoint yet, so this reads the client's
// copy of the seed roster (same source as the People page). It matches the
// server's seed today, and the server still rejects any recipient who isn't
// enrolled. When an endpoint exists, this is the one function to swap.
export function getCourseMembers(cid: string): CourseMember[] {
  return getEnrolledUsers(cid)
    .map((u) => ({ _id: u._id, name: `${u.firstName} ${u.lastName}`.trim(), role: u.role }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
