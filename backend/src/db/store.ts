import * as memoryDb from "./memoryDb.js";
import { createSqliteStore, type DbStore } from "./sqliteDb.js";

const memoryStore: DbStore = {
  mode: "memory",
  users: memoryDb.users,
  courses: memoryDb.courses,
  deadlines: memoryDb.deadlines,
  syllabi: memoryDb.syllabi,
  eventsInRange: memoryDb.eventsInRange,
  confirmSyllabus: memoryDb.confirmSyllabus,
};

let activeStore: DbStore = memoryStore;
let initPromise: Promise<DbStore> | null = null;

export async function initStore(): Promise<DbStore> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const sqlite = await createSqliteStore();
      activeStore = sqlite;
      console.log("[DB] Active store: SQLite");
      return activeStore;
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      activeStore = memoryStore;
      console.warn(`[DB] Active store: in-memory fallback (${reason})`);
      return activeStore;
    }
  })();

  return initPromise;
}

export function getStore(): DbStore {
  return activeStore;
}
