import { toEvents, useData } from "@/store/dataStore";
import { busyWeeks, DEFAULT_WEIGHT, loadOf } from "@/utils/busyWeeks";
import { addDays, iso, parseIso, shortDate, weekStart } from "@/utils/date";
import { useMemo, useState } from "react";

const TOP_N = 3;

export default function BusyWeek() {
  const courses = useData((s) => s.courses);
  const loading = useData((s) => s.loading);
  const [thisWeek] = useState(() => iso(weekStart(new Date())));
  const weeks = useMemo(() => busyWeeks(toEvents(courses)), [courses]);
  const max = Math.max(1, ...weeks.map((w) => w.score));
  const top = new Set(
    weeks
      .filter((w) => w.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP_N)
      .map((w) => w.start),
  );

  return (
    <main className="min-h-0 min-w-0 overflow-y-auto px-7 py-[18px]">
      <header className="mb-6 flex flex-col gap-1">
        <h2 className="text-[30px]">Busy weeks</h2>
        <p className="max-w-3xl text-sm text-neutral-700">
          Each week’s load is the total grade weight due that week. Items without a weight count by
          category ({Object.entries(DEFAULT_WEIGHT).map(([k, v]) => `${k} ${v}`).join(", ")}). The{" "}
          {TOP_N} heaviest weeks are highlighted.
        </p>
      </header>

      {!loading && weeks.length === 0 && (
        <p className="text-muted-foreground">No deadlines yet. Add a course or upload a syllabus.</p>
      )}

      <ol className="flex max-w-5xl flex-col">
        {weeks.map((w) => {
          const start = parseIso(w.start);
          const isTop = top.has(w.start);
          const past = w.start < thisWeek;
          return (
            <li
              key={w.start}
              className={`grid grid-cols-[150px_minmax(0,1fr)_56px] items-start gap-4 border-b border-foreground/8 py-3 ${past ? "opacity-55" : ""} ${w.start === thisWeek ? "bg-steel-100" : ""}`}
            >
              <div className="flex flex-col px-2 leading-tight">
                <span className="font-heading text-base font-semibold">
                  {shortDate(start)} – {shortDate(addDays(start, 6))}
                </span>
                {w.start === thisWeek && (
                  <span className="text-[11px] tracking-widest text-steel-700 uppercase">This week</span>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="h-4 bg-neutral-200" aria-hidden>
                  <div
                    className={`h-full ${isTop ? "bg-steel-800" : "bg-steel-400"}`}
                    style={{ width: `${(w.score / max) * 100}%` }}
                  />
                </div>
                {w.items.length > 0 && (
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-neutral-700">
                    {w.items.map((e) => (
                      <span
                        key={e.id}
                        className={`flex items-center gap-1 ${e.completed ? "line-through" : ""}`}
                        title={`${e.course.code} · ${e.category} · load ${loadOf(e)}`}
                      >
                        <span className="size-[7px] flex-none" style={{ background: e.course.color }} />
                        {e.course.code} {e.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span
                className={`text-right font-heading text-lg font-semibold ${isTop ? "text-steel-800" : "text-neutral-600"}`}
              >
                {Math.round(w.score)}
              </span>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
