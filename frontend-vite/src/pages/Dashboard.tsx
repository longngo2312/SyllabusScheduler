import type { CalendarEvent } from "@/@types/models";
import { ListView, MonthView, WeekView } from "@/components/calendar/CalendarViews";
import { Button } from "@/components/ui/button";
import { Badge, SOURCE_TONE } from "@/components/ui/fields";
import { Input } from "@/components/ui/input";
import { toEvents, useData } from "@/store/dataStore";
import { addDays, DOW, iso, parseIso, shortDate, weekStart as sundayOf } from "@/utils/date";
import { Effects } from "@animate-ui/react/primitives/effects/effect";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import {
  blur,
  ReducedMotionConfig,
  shift,
  spring,
  transition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { ChevronLeft, ChevronRight, Search, Upload } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  type HTMLMotionProps,
  type Transition,
  type Variants,
} from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

const VIEWS = ["month", "week", "list"] as const;
type View = (typeof VIEWS)[number];
const VIEW_KEY = "calendar-view";

// "More" level: tab panels' 12px slide (shift.tabs) ×1.5 for the calendar card.
const GRID_SHIFT = 18;

/**
 * A directional swap. Variants read the direction through AnimatePresence's `custom`,
 * so the element leaving goes the way of the latest click, not of the click that brought it.
 */
function swapVariants(axis: "x" | "y", distance: number, filter: string, enter: Transition, leave: Transition): Variants {
  const at = (v: number) => (axis === "x" ? { x: v } : { y: v });
  return {
    from: (d: number) => ({ opacity: 0, ...at(d * distance), filter }),
    shown: { opacity: 1, ...at(0), filter: "blur(0px)", transition: enter },
    gone: (d: number) => ({ opacity: 0, ...at(-d * distance), filter, transition: leave }),
  };
}

/** A swapping panel; while it leaves it can’t be tabbed into (A17). */
function SwapPanel(props: HTMLMotionProps<"div">) {
  const present = useIsPresent();
  return <motion.div {...props} inert={!present} />;
}

const firstOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

function Dashboard() {
  const [today] = useState(() => new Date());
  const todayIso = iso(today);
  const weekStart = iso(addDays(today, -today.getDay()));
  const weekEnd = iso(addDays(today, 6 - today.getDay()));

  // What the calendar shows: a view, and a date anchoring its period (a month, or the week holding it).
  const [view, setView] = useState<View>(() => {
    const saved = localStorage.getItem(VIEW_KEY);
    return VIEWS.includes(saved as View) ? (saved as View) : "month";
  });
  const [cursor, setCursor] = useState(today);
  const [dir, setDir] = useState(1);
  useEffect(() => localStorage.setItem(VIEW_KEY, view), [view]);

  const pickView = (v: View) => {
    if (v === view) return;
    setDir(VIEWS.indexOf(v) > VIEWS.indexOf(view) ? 1 : -1); // panels slide by the tabs’ order
    setView(v);
  };
  const shiftPeriod = (n: number) => {
    setDir(n);
    if (view === "week") return setCursor(addDays(cursor, 7 * n));
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + n, 1);
    setCursor(sameMonth(next, today) ? today : next); // landing on this month puts the week view on today
  };
  const goToday = () => {
    setDir(today >= cursor ? 1 : -1);
    setCursor(today);
  };

  const courses = useData((s) => s.courses);
  const [query, setQuery] = useState("");
  const all = useMemo(() => toEvents(courses), [courses]);
  const events = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((e) => !q || `${e.title} ${e.course.code} ${e.category}`.toLowerCase().includes(q));
  }, [all, query]);
  const byDate = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    for (const e of events) m.set(e.date, [...(m.get(e.date) ?? []), e]);
    return m;
  }, [events]);

  const upcomingEnd = iso(addDays(today, 6));
  const upcoming = events.filter((e) => !e.completed && e.date >= todayIso && e.date <= upcomingEnd);
  const thisWeek = all.filter((e) => e.date >= weekStart && e.date <= weekEnd);
  const doneThisWeek = thisWeek.filter((e) => e.completed).length;
  const openTotal = all.filter((e) => !e.completed && e.date >= todayIso).length;

  const panelIn = useTempoTransition(transition.panelIn);
  const panelOut = useTempoTransition(transition.panelOut);
  const reveal = useTempoTransition(transition.reveal);
  const titleSwap = swapVariants("y", shift.handoff, blur.surface, reveal, panelOut);
  const gridSwap = swapVariants("x", GRID_SHIFT, blur.panel, panelIn, panelOut);

  const period = view === "week" ? sundayOf(cursor) : firstOfMonth(cursor);
  const periodKey = `${view}:${iso(period)}`;
  const unit = view === "week" ? "week" : "month";
  let title = period.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  if (view === "week") {
    const end = addDays(period, 6);
    title = `${shortDate(period)} – ${sameMonth(period, end) ? end.getDate() : shortDate(end)}, ${end.getFullYear()}`;
  }

  return (
    <main className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] gap-5 p-6">
      <ReducedMotionConfig>
        <header className="flex flex-wrap items-center gap-3">
          {/* Width reserved so the controls beside the changing title never move. */}
          <h1 className="relative w-[290px] overflow-clip text-[28px] whitespace-nowrap">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.span
                key={title}
                className="block"
                custom={dir}
                variants={titleSwap}
                initial="from"
                animate="shown"
                exit="gone"
              >
                {title}
              </motion.span>
            </AnimatePresence>
          </h1>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" aria-label={`Previous ${unit}`} onClick={() => shiftPeriod(-1)}>
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon-sm" aria-label={`Next ${unit}`} onClick={() => shiftPeriod(1)}>
              <ChevronRight />
            </Button>
          </div>
          <Button variant="secondary" size="sm" onClick={goToday}>
            Today
          </Button>
          {/* The selected view’s pill glides between options on spring.selection. */}
          <Highlight
            controlledItems
            value={view}
            click={false}
            transition={spring.selection}
            className="inset-0 rounded-full bg-card shadow-sm"
          >
            <div className="ml-1 inline-flex gap-1 rounded-full bg-separator/60 p-1" role="group" aria-label="Calendar view">
              {VIEWS.map((v) => (
                <HighlightItem key={v} value={v} as="span" className="rounded-full">
                  <button
                    type="button"
                    aria-pressed={v === view}
                    onClick={() => pickView(v)}
                    className={`h-7 rounded-full px-3.5 text-[13px] font-medium capitalize transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ignition/30 focus-visible:outline-none ${v === view ? "text-ink" : "text-ink-2 hover:text-ink"}`}
                  >
                    {v}
                  </button>
                </HighlightItem>
              ))}
            </div>
          </Highlight>
          <label className="relative ml-auto">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" aria-hidden />
            <Input
              className="w-[260px] rounded-full pl-9"
              placeholder="Search deadlines or courses…"
              aria-label="Filter deadlines"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <Button asChild>
            <Link to="/dashboard/uploaded-syllabus">
              <Upload /> Upload syllabus
            </Link>
          </Button>
        </header>

        <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_320px] gap-5">
          {/* A new period or view swaps the card’s content: the old one slides toward the start into blur.panel. */}
          <section className="surface relative min-h-0 overflow-clip p-4" aria-label={title}>
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <SwapPanel
                key={periodKey}
                custom={dir}
                variants={gridSwap}
                initial="from"
                animate="shown"
                exit="gone"
                className="h-full"
              >
                {view === "month" && <MonthView month={period} byDate={byDate} todayIso={todayIso} />}
                {view === "week" && <WeekView start={period} byDate={byDate} todayIso={todayIso} />}
                {view === "list" && <ListView month={period} events={events} todayIso={todayIso} />}
              </SwapPanel>
            </AnimatePresence>
          </section>

          <aside className="flex min-h-0 flex-col gap-5 overflow-y-auto">
            <section className="surface grid grid-cols-3 gap-2 p-4" aria-label="This week">
              <Stat label="Due this week" value={thisWeek.length} />
              <Stat label="Done this week" value={doneThisWeek} />
              <Stat label="Still open" value={openTotal} />
            </section>

            <section className="surface flex flex-col gap-1 p-4">
              <div className="mb-1 flex items-baseline justify-between">
                <h2 className="text-[17px]">Next 7 days</h2>
                <span className="text-[13px] text-ink-2 tabular-nums">
                  {upcoming.length} {upcoming.length === 1 ? "item" : "items"}
                </span>
              </div>
              {upcoming.length === 0 ? (
                <p className="py-6 text-center text-[14px] text-ink-2">Nothing due. Nice.</p>
              ) : (
                <ul className="flex flex-col">
                  {/* "More": the list's first view staggers in, 70ms apart. */}
                  <Effects asChild fade slide={{ offset: 12 }} blur={{ initialBlur: 4 }} holdDelay={70}>
                    {upcoming.map((e) => {
                      const d = parseIso(e.date);
                      return (
                        <li
                          key={e.id}
                          className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3 border-b border-separator py-2.5 last:border-b-0"
                        >
                          <div className="flex flex-col items-center rounded-lg bg-canvas py-1 leading-none">
                            <span className="text-[10px] font-semibold tracking-wider text-ink-2 uppercase">
                              {DOW[d.getDay()]}
                            </span>
                            <span className="text-[17px] font-semibold tabular-nums">{d.getDate()}</span>
                          </div>
                          <div className="flex min-w-0 flex-col gap-1">
                            <span className="truncate text-[14px] font-medium">{e.title}</span>
                            <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
                              <Swatch e={e} />
                              {e.course.code}
                              {e.time ? ` · ${e.time}` : ""}
                              <span className="ml-auto">
                                <Badge tone={SOURCE_TONE[e.source] ?? "gray"}>{e.source}</Badge>
                              </span>
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </Effects>
                </ul>
              )}
            </section>
            {/* Phase 2: policy reminder card from GET /reminders goes here. */}
          </aside>
        </div>
      </ReducedMotionConfig>
    </main>
  );
}

/** A stat that counts up to its value (shown at once under reduced motion). */
function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-canvas px-3 py-2.5">
      <CountingNumber number={value} className="text-[24px] leading-none font-semibold tabular-nums" />
      <span className="text-[11px] leading-tight text-ink-2">{label}</span>
    </div>
  );
}

function Swatch({ e }: { e: CalendarEvent }) {
  return <span className="size-[7px] flex-none rounded-full" style={{ background: e.course.color }} />;
}

export default Dashboard;
