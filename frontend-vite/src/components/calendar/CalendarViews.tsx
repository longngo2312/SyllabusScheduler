import type { CalendarEvent } from "@/@types/models";
import { Badge, DoneCheckbox, SOURCE_TONE } from "@/components/ui/fields";
import { useData } from "@/store/dataStore";
import { addDays, DOW, iso, parseIso } from "@/utils/date";
import { Fragment, useEffect, useRef } from "react";
import type React from "react";

type ByDate = Map<string, CalendarEvent[]>;

const tint = (e: CalendarEvent, strong: number, faint: number) =>
  `color-mix(in srgb, ${e.course.color} ${e.completed ? faint : strong}%, transparent)`;

function Swatch({ e }: { e: CalendarEvent }) {
  return <span className="size-[7px] flex-none rounded-full" style={{ background: e.course.color }} />;
}

/** Every day shown in the month grid: whole weeks, Sunday first. */
function monthCells(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const count = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;
  const start = addDays(first, -first.getDay());
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

export function MonthView({ month, byDate, todayIso }: { month: Date; byDate: ByDate; todayIso: string }) {
  const cells = monthCells(month);
  const today = parseIso(todayIso);
  const weekStart = iso(addDays(today, -today.getDay()));
  const weekEnd = iso(addDays(today, 6 - today.getDay()));
  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)] gap-2">
      <div className="grid grid-cols-7">
        {DOW.map((d) => (
          <span key={d} className="section-label px-2">
            {d}
          </span>
        ))}
      </div>
      <div
        className="grid grid-cols-7 overflow-hidden rounded-xl border"
        style={{ gridTemplateRows: `repeat(${cells.length / 7}, minmax(0, 1fr))` }}
      >
        {cells.map((d, i) => {
          const key = iso(d);
          const inMonth = d.getMonth() === month.getMonth();
          const isToday = key === todayIso;
          const inWeek = key >= weekStart && key <= weekEnd;
          return (
            <div
              key={key}
              className={`flex min-h-0 flex-col gap-[3px] overflow-hidden border-separator px-1.5 py-1.5 ${i % 7 ? "border-l" : ""} ${i >= 7 ? "border-t" : ""} ${inWeek ? "bg-signal-blue-bg/50" : ""}`}
            >
              <span
                className={`grid size-6 flex-none place-items-center rounded-full text-[13px] font-semibold tabular-nums ${isToday ? "bg-ignition text-white" : inMonth ? "text-ink" : "text-ink-2/40"}`}
              >
                {d.getDate()}
              </span>
              {(byDate.get(key) ?? []).map((e) => (
                <div
                  key={e.id}
                  className={`flex items-center gap-1.5 rounded-md px-1.5 py-[2px] text-[11.5px] leading-tight whitespace-nowrap ${e.completed ? "text-ink-2/60 line-through" : "text-ink"}`}
                  style={{ background: tint(e, 13, 6) }}
                  title={`${e.course.code} · ${e.title}`}
                >
                  <Swatch e={e} />
                  <span className="truncate">{e.title}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Seven day columns, each a stack of event cards (color edge, title, course · time, weight). */
export function WeekView({ start, byDate, todayIso }: { start: Date; byDate: ByDate; todayIso: string }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const empty = days.every((d) => !byDate.get(iso(d))?.length);
  return (
    <div className="relative grid h-full grid-cols-7 overflow-hidden rounded-xl border">
      {empty && (
        <p className="pointer-events-none absolute inset-0 z-10 m-auto h-fit w-fit rounded-full bg-card px-4 py-2 text-[14px] text-ink-2 shadow-card">
          Nothing due this week.
        </p>
      )}
      {days.map((d, i) => {
        const key = iso(d);
        const items = byDate.get(key) ?? [];
        const isToday = key === todayIso;
        return (
          <section
            key={key}
            aria-label={d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            className={`flex min-h-0 min-w-0 flex-col border-separator ${i ? "border-l" : ""} ${isToday ? "bg-signal-blue-bg/50" : ""}`}
          >
            <header className="flex items-center gap-2 border-b border-separator px-2.5 py-2">
              <span className="section-label">{DOW[d.getDay()]}</span>
              <span
                className={`grid size-7 place-items-center rounded-full text-[14px] font-semibold tabular-nums ${isToday ? "bg-ignition text-white" : "text-ink"}`}
              >
                {d.getDate()}
              </span>
              {items.length > 0 && <span className="ml-auto text-[11px] text-ink-2 tabular-nums">{items.length}</span>}
            </header>
            <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-1.5">
              {items.map((e) => (
                <li
                  key={e.id}
                  title={`${e.course.code} · ${e.title}`}
                  className={`rounded-lg border-l-[3px] px-2 py-1.5 ${e.completed ? "opacity-60" : ""}`}
                  style={{ borderLeftColor: e.course.color, background: tint(e, 10, 5) }}
                >
                  <p className={`text-[13px] leading-snug font-semibold ${e.completed ? "line-through" : ""}`}>{e.title}</p>
                  <p className="truncate text-[11.5px] text-ink-2">
                    {e.course.code}
                    {e.time ? ` · ${e.time}` : ""}
                  </p>
                  {e.weight != null && <p className="text-[11px] text-ink-2">{e.weight}% of grade</p>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** The month as an agenda grouped by day, opened at today; deadlines can be ticked off here. */
export function ListView({ month, events, todayIso }: { month: Date; events: CalendarEvent[]; todayIso: string }) {
  const patchDeadline = useData((s) => s.patchDeadline);
  const scroller = useRef<HTMLDivElement>(null);
  const todayGroup = useRef<HTMLElement>(null);
  const from = iso(month);
  const to = iso(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const groups = new Map<string, CalendarEvent[]>();
  for (const e of events) if (e.date >= from && e.date <= to) groups.set(e.date, [...(groups.get(e.date) ?? []), e]);
  // Open at today: its group, or a "Today" divider before the next day with deadlines.
  const inMonth = todayIso >= from && todayIso <= to;
  const next = [...groups.keys()].find((k) => k >= todayIso);
  const divider = inMonth && !groups.has(todayIso);

  useEffect(() => {
    const box = scroller.current;
    const el = todayGroup.current;
    if (box && el) box.scrollTop = el.offsetTop - 8;
  }, []);

  const todayDivider = (
    <div
      ref={todayGroup as React.RefObject<HTMLDivElement>}
      className="flex items-center gap-3 py-2 text-[12px] font-semibold text-ignition"
    >
      <span className="h-px flex-1 bg-ignition/30" />
      Today · {parseIso(todayIso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · nothing due
      <span className="h-px flex-1 bg-ignition/30" />
    </div>
  );

  if (groups.size === 0)
    return (
      <div className="grid h-full place-items-center text-[15px] text-ink-2">
        Nothing due in {month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}.
      </div>
    );

  return (
    <div ref={scroller} className="relative h-full overflow-y-auto pr-1">
      {[...groups].map(([date, items]) => {
        const d = parseIso(date);
        const isToday = date === todayIso;
        const past = date < todayIso;
        return (
          <Fragment key={date}>
          {divider && date === next && todayDivider}
          <section
            ref={isToday ? todayGroup : undefined}
            aria-label={d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            className={`grid grid-cols-[64px_minmax(0,1fr)] gap-4 border-b border-separator py-3 last:border-b-0 ${past ? "opacity-70" : ""}`}
          >
            <div className="flex flex-col items-center gap-1 pt-0.5">
              <span className="section-label text-[11px]">{DOW[d.getDay()]}</span>
              <span
                className={`grid size-9 place-items-center rounded-full text-[17px] font-semibold tabular-nums ${isToday ? "bg-ignition text-white" : "text-ink"}`}
              >
                {d.getDate()}
              </span>
              {isToday && <Badge tone="blue">Today</Badge>}
            </div>
            <ul className="flex flex-col gap-1.5">
              {items.map((e) => (
                <li
                  key={e.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2.5"
                  style={{ background: tint(e, 8, 4) }}
                >
                  <DoneCheckbox
                    checked={e.completed}
                    onChange={(v) => patchDeadline(e.id, e.title, { completed: v })}
                    label={`Mark ${e.title} complete`}
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className={`truncate text-[14px] font-semibold ${e.completed ? "text-ink-2 line-through" : ""}`}>
                      {e.title}
                    </span>
                    <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
                      <Swatch e={e} />
                      {e.course.code} · {e.category}
                      {e.time ? ` · ${e.time}` : ""}
                      {e.weight != null ? ` · ${e.weight}%` : ""}
                    </span>
                  </div>
                  <Badge tone={SOURCE_TONE[e.source] ?? "gray"}>{e.source}</Badge>
                </li>
              ))}
            </ul>
          </section>
          </Fragment>
        );
      })}
      {divider && !next && todayDivider}
    </div>
  );
}
