// The one client for talking to webdev-server. Every request sends the session
// cookie (credentials: "include"), which the server needs to know who you are.
//
// NEXT_PUBLIC_API_URL must be written out literally so Next.js inlines it at
// build time. Set it in .env.local locally and in Vercel's environment settings.
// Only a development build falls back to the local server; a production build
// without it has no server to call, and every request says so.
const DEV_API_URL = "http://localhost:4000";
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "production" ? "" : DEV_API_URL)
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  // status 0 means the request never got a response (server down, CORS, offline).
  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const isApiError = (err: unknown, status?: number): err is ApiError =>
  err instanceof ApiError && (status === undefined || err.status === status);

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

function messageFrom(data: unknown, status: number) {
  if (data && typeof data === "object" && "message" in data && typeof data.message === "string") {
    return data.message;
  }
  return `Request failed (${status})`;
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  if (!API_URL) {
    throw new ApiError(0, "This build has no server address: NEXT_PUBLIC_API_URL wasn't set when it was built.");
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, `Can't reach the server at ${API_URL}. Is it running?`);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) throw new ApiError(res.status, messageFrom(data, res.status), data);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown = {}) => request<T>("POST", path, body),
  put: <T>(path: string, body: unknown = {}) => request<T>("PUT", path, body),
  patch: <T>(path: string, body: unknown = {}) => request<T>("PATCH", path, body),
  delete: <T = null>(path: string) => request<T>("DELETE", path),
};
