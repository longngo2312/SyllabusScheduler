// Run: node --experimental-strip-types src/utils/busyWeeks.check.ts
import type { CalendarEvent } from "@/@types/models";
import { busyWeeks } from "./busyWeeks.ts";

const check = (ok: boolean, msg: string) => {
  if (!ok) throw new Error(msg);
};
const ev = (date: string, category: string, weight: number | null = null) =>
  ({ id: date + category, date, category, weight, title: "", source: "Manual", completed: false, course: { id: "c", code: "X", color: "" } }) as CalendarEvent;

const weeks = busyWeeks([
  ev("2026-10-14", "exam"), // Wed → week of Sun Oct 11, default 20
  ev("2026-10-17", "quiz", 2), // Sat, same week, explicit weight
  ev("2026-11-01", "reading"), // Sun → its own week start, default 1
]);
check(weeks.length === 4, `expected 4 weeks incl. 2 empty, got ${weeks.length}`);
check(weeks[0].start === "2026-10-11" && weeks[0].score === 22, `week 1: ${JSON.stringify(weeks[0])}`);
check(weeks[1].score === 0 && weeks[2].score === 0, "middle weeks should be empty");
check(weeks[3].start === "2026-11-01" && weeks[3].score === 1, `last week: ${JSON.stringify(weeks[3])}`);
check(busyWeeks([]).length === 0, "no events → no weeks");
console.log("busyWeeks ok");
