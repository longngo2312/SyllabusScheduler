import type { CalendarEvent, Course } from "@/@types/models";
import { ApiError, errMsg, getCourses } from "@/services/api";
import { toast, type Toast } from "@/store/toastStore";
import { create } from "zustand";

interface DataState {
  courses: Course[];
  loading: boolean;
  load: () => Promise<void>;
  /**
   * Run a mutation, toast `failTitle` if it throws, then reload courses.
   * Resolves to fn's result, or undefined on failure.
   */
  run: <T>(fn: () => Promise<T>, failTitle?: string) => Promise<T | undefined>;
}

/** Toast an error, except a 401: api() already logged out and said "Session expired". */
export function reportError(title: string, e: unknown, action?: Toast["action"]) {
  if (e instanceof ApiError && e.status === 401) return;
  toast.error(title, errMsg(e), action);
}

export const useData = create<DataState>()((set, get) => ({
  courses: [],
  loading: false,
  load: async () => {
    set({ loading: true });
    try {
      set({ courses: await getCourses() });
    } catch (e) {
      reportError("Couldn’t load your courses", e, { label: "Try again", onClick: () => get().load() });
    } finally {
      set({ loading: false });
    }
  },
  run: async (fn, failTitle = "Couldn’t save your changes") => {
    try {
      return await fn();
    } catch (e) {
      reportError(failTitle, e);
    } finally {
      await get().load();
    }
  },
}));

// ponytail: events are derived from GET /courses (which includes deadlines) instead of
// GET /events, so one fetch keeps every page in sync. Switch if course payloads get large.
export const toEvents = (courses: Course[]): CalendarEvent[] =>
  courses
    .flatMap((c) =>
      c.deadlines.map((d) => ({
        id: d.id,
        date: d.dueDate,
        time: d.dueTime,
        title: d.title,
        category: d.category,
        weight: d.weight,
        source: d.source,
        completed: d.completed,
        course: { id: c.id, code: c.code, color: c.color },
      })),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
