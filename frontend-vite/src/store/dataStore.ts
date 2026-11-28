import type { CalendarEvent, Course } from "@/@types/models";
import { errMsg, getCourses } from "@/services/api";
import { create } from "zustand";

interface DataState {
  courses: Course[];
  loading: boolean;
  error: string | null;
  load: () => Promise<void>;
  /** Run a mutation, surface its error, then reload courses. Resolves to fn's result, or undefined on failure. */
  run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  clearError: () => void;
}

export const useData = create<DataState>()((set, get) => ({
  courses: [],
  loading: false,
  error: null,
  load: async () => {
    set({ loading: true });
    try {
      set({ courses: await getCourses() });
    } catch (e) {
      set({ error: errMsg(e) });
    } finally {
      set({ loading: false });
    }
  },
  run: async (fn) => {
    try {
      return await fn();
    } catch (e) {
      set({ error: errMsg(e) });
    } finally {
      await get().load();
    }
  },
  clearError: () => set({ error: null }),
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
