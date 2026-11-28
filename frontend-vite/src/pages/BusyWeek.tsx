import { Badge } from "@/components/ui/fields";
import { toEvents, useData } from "@/store/dataStore";
import { busyWeeks, DEFAULT_WEIGHT, loadOf } from "@/utils/busyWeeks";
import { addDays, iso, parseIso, shortDate, weekStart } from "@/utils/date";
import { Effect } from "@animate-ui/react/primitives/effects/effect";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { ReducedMotionConfig, spring, useTempoTransition } from "@animate-ui/react/utils/motion";
import { motion } from "motion/react";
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
  const grow = useTempoTransition(spring.number);

  return (
    <main className="min-h-0 min-w-0 overflow-y-auto p-6">
      <header className="mb-5 flex flex-col gap-1.5">
        <h1 className="text-[30px]">Busy weeks</h1>
        <p className="max-w-3xl text-[15px] text-ink-2">
          Each week’s load is the total grade weight due that week. Items without a weight count by
          category ({Object.entries(DEFAULT_WEIGHT).map(([k, v]) => `${k} ${v}`).join(", ")}). The {TOP_N}{" "}
          heaviest weeks are marked <span className="font-semibold text-ink">Peak</span>.
        </p>
      </header>

      {!loading && weeks.length === 0 && (
        <div className="surface p-10 text-center text-[15px] text-ink-2">
          No deadlines yet. Add a course or upload a syllabus.
        </div>
      )}

      {weeks.length > 0 && (
        <ReducedMotionConfig>
          <ol className="surface flex max-w-5xl flex-col p-2">
            {weeks.map((w) => {
              const start = parseIso(w.start);
              const isTop = top.has(w.start);
              const past = w.start < thisWeek;
              const current = w.start === thisWeek;
              const pct = (w.score / max) * 100;
              return (
                // Rows come in as they scroll into view: those in the same view arrive together.
                <Effect key={w.start} asChild inView inViewOnce fade slide={{ offset: 12 }} blur={{ initialBlur: 4 }}>
                  <li
                    className={`grid grid-cols-[150px_minmax(0,1fr)_64px] items-start gap-4 rounded-xl px-3 py-3 ${current ? "bg-accent" : ""} ${past ? "opacity-60" : ""}`}
                  >
                    <div className="flex flex-col gap-1 leading-tight">
                      <span className="text-[14px] font-semibold">
                        {shortDate(start)} – {shortDate(addDays(start, 6))}
                      </span>
                      <span className="flex gap-1">
                        {current && <Badge tone="blue">This week</Badge>}
                        {isTop && <Badge tone="amber">Peak</Badge>}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2 pt-1">
                      {/* The bar slides to its value inside a clipped track on spring.number (B9: never scaleX). */}
                      <div className="h-2.5 overflow-clip rounded-full bg-canvas" aria-hidden>
                        <motion.div
                          className={`h-full w-full rounded-full ${isTop ? "bg-ignition" : "bg-ignition/35"}`}
                          initial={{ x: "-100%" }}
                          whileInView={{ x: `${pct - 100}%`, transition: grow }}
                          viewport={{ once: true }}
                        />
                      </div>
                      {w.items.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {w.items.map((e) => (
                            <span
                              key={e.id}
                              className={`inline-flex items-center gap-1.5 rounded-full bg-canvas px-2 py-0.5 text-[12px] ${e.completed ? "text-ink-2 line-through" : "text-ink"}`}
                              title={`${e.course.code} · ${e.category} · load ${loadOf(e)}`}
                            >
                              <span className="size-1.5 flex-none rounded-full" style={{ background: e.course.color }} />
                              {e.course.code} {e.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <CountingNumber
                      number={Math.round(w.score)}
                      inView
                      inViewOnce
                      className={`text-right text-[20px] leading-none font-semibold tabular-nums ${isTop ? "text-ignition" : "text-ink-2"}`}
                    />
                  </li>
                </Effect>
              );
            })}
          </ol>
        </ReducedMotionConfig>
      )}
    </main>
  );
}
