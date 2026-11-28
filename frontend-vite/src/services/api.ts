import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from "@/@types/auth";
import type {
  Course,
  CourseInput,
  Deadline,
  DeadlineInput,
  Syllabus,
  SyllabusDraft,
} from "@/@types/models";
import { useAuth } from "@/store/authStore";
import { toast } from "@/store/toastStore";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** What to tell the user when the server didn't send a usable message of its own. */
function fallbackMessage(status: number) {
  if (status === 0) return "Can’t reach the server. Check your connection and try again.";
  if (status >= 500) return "The server ran into a problem or isn’t running. Please try again in a moment.";
  const known: Record<number, string> = {
    400: "Some of the details aren’t valid. Check them and try again.",
    401: "Your session has expired. Please log in again.",
    403: "You don’t have access to that.",
    404: "We couldn’t find what you were looking for.",
    413: "That file is too large.",
    429: "Too many attempts. Wait a moment and try again.",
  };
  return known[status] ?? `Request failed (${status}).`;
}

// ponytail: VITE_MOCK=true serves the not-yet-built endpoints from services/mock.ts (localStorage).
// Auth always goes to the real backend. Set VITE_MOCK=false once the backend has the full contract.
const MOCK = import.meta.env.VITE_MOCK === "true";
const LIVE = new Set(["/login", "/signup", "/me"]);

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (MOCK && !LIVE.has(path)) return (await import("./mock")).mockApi(path, init) as Promise<T>;

  const { token, logout } = useAuth.getState();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData))
    headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, fallbackMessage(0));
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      logout();
      toast.error("Session expired", "Please log in again to continue.");
    }
    // A 5xx body is server internals (or the dev proxy's), not something to show the user.
    const message = res.status < 500 && typeof data.message === "string" ? data.message : null;
    throw new ApiError(res.status, message ?? fallbackMessage(res.status));
  }
  return data as T;
}

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

// Auth
export const login = (b: LoginRequest) => api<AuthResponse>("/login", send("POST", b));
export const signup = (b: RegisterRequest) => api<AuthResponse>("/signup", send("POST", b));
export const getMe = () => api<{ user: User }>("/me").then((r) => r.user);

// Courses
export const getCourses = () =>
  api<{ courses: Course[] }>("/courses").then((r) => r.courses);
export const createCourse = (b: CourseInput) =>
  api<{ course: Course }>("/courses", send("POST", b)).then((r) => r.course);
export const updateCourse = (id: string, b: Partial<CourseInput>) =>
  api<{ course: Course }>(`/courses/${id}`, send("PUT", b)).then((r) => r.course);
export const deleteCourse = (id: string) => api(`/courses/${id}`, send("DELETE"));

// Deadlines
export const addDeadline = (courseId: string, b: DeadlineInput) =>
  api<{ deadline: Deadline }>(`/courses/${courseId}/deadlines`, send("POST", b));
export const updateDeadline = (id: string, b: Partial<Deadline>) =>
  api<{ deadline: Deadline }>(`/deadlines/${id}`, send("PATCH", b));
export const deleteDeadline = (id: string) => api(`/deadlines/${id}`, send("DELETE"));

// Syllabi
export function uploadSyllabus(file: File) {
  const body = new FormData();
  body.append("file", file);
  return api<{ syllabus: Syllabus }>("/syllabi", { method: "POST", body }).then(
    (r) => r.syllabus,
  );
}
export const saveDraft = (id: string, draft: SyllabusDraft) =>
  api<{ syllabus: Syllabus }>(`/syllabi/${id}/draft`, send("PUT", { draft }));
export const confirmSyllabus = (id: string) =>
  api<{ course: Course }>(`/syllabi/${id}/confirm`, send("POST")).then((r) => r.course);
