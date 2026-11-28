import type { CalendarEvent } from "@/@types/models";
import { addDays, iso, parseIso, weekStart } from "./date.ts";

/** Load for items with no grade weight, by category. */
export const DEFAULT_WEIGHT: Record<string, number> = {
  exam: 20,
  project: 15,
  quiz: 5,
  assignment: 5,
  reading: 1,
};

export const loadOf = (e: Pick<CalendarEvent, "weight" | "category">) =>
  e.weight ?? DEFAULT_WEIGHT[e.category] ?? 1;

export interface Week {
  start: string; // Sunday, YYYY-MM-DD
  items: CalendarEvent[];
  score: number;
}

/** Every Sunday-start week from the first to the last event (empty weeks included), scored by Σ load. */
export function busyWeeks(events: CalendarEvent[]): Week[] {
  if (events.length === 0) return [];
  const dates = events.map((e) => e.date).sort();
  const groups = new Map<string, CalendarEvent[]>();
  for (const e of events) {
    const k = iso(weekStart(parseIso(e.date)));
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const weeks: Week[] = [];
  for (let d = weekStart(parseIso(dates[0])); iso(d) <= dates[dates.length - 1]; d = addDays(d, 7)) {
    const items = groups.get(iso(d)) ?? [];
    weeks.push({ start: iso(d), items, score: items.reduce((s, e) => s + loadOf(e), 0) });
  }
  return weeks;
}
