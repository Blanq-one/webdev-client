import { api } from "../../lib/api";

// Server roles: see webdev-server Kambaz/Users/schema.js.
export type Role = "STUDENT" | "TA" | "FACULTY";

export interface User {
  _id: string;
  username: string;
  firstName: string;
  lastName: string;
  email?: string;
  dob?: string;
  role: Role;
}

export interface SignupInput {
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export const signin = (username: string, password: string) =>
  api.post<User>("/api/users/signin", { username, password });

export const signup = (input: SignupInput) => api.post<User>("/api/users/signup", input);

export const signout = () => api.post<unknown>("/api/users/signout");

export const fetchProfile = () => api.post<User>("/api/users/profile");
