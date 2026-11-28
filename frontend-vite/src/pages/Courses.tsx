import type { Course, Deadline } from "@/@types/models";
import { Button } from "@/components/ui/button";
import { Badge, CategoryOptions, DoneCheckbox, FIELD, SELECT, SOURCE_TONE } from "@/components/ui/fields";
import { Input } from "@/components/ui/input";
import {
  addDeadline,
  createCourse,
  deleteCourse,
  deleteDeadline,
  updateCourse,
} from "@/services/api";
import { useData } from "@/store/dataStore";
import { toast } from "@/store/toastStore";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import {
  blur,
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps, FormEvent } from "react";
import { Link, useSearchParams } from "react-router";

const CELL =
  "h-8 rounded-lg border-transparent bg-transparent px-2 hover:border-input/50 focus-visible:bg-card";
// Deadline rows: done · title · category · due · time · weight · source · delete
const ROW = "grid grid-cols-[28px_minmax(0,1fr)_120px_150px_116px_76px_88px_32px] items-center gap-1.5";
const LABEL = "flex flex-col gap-1.5 text-[13px] font-semibold text-ink";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

/** List-recipe motion: added rows rise out of a blur, removed ones fade, the rest close the gap. */
function useRowMotion() {
  const reflow = useTempoTransition(spring.reflow);
  const fade = useTempoTransition(transition.fade);
  return {
    layout: "position" as const,
    // "More" level: rises 12px out of blur.surface.
    initial: { opacity: 0, y: 12, filter: blur.surface },
    animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { ...reflow, opacity: fade, filter: fade } },
    exit: { opacity: 0, scale: 0.96, transition: fade },
    transition: reflow,
  };
}

/** A removed row hands focus to its neighbour and can't be tabbed to while it leaves (A17). */
function leave(el: HTMLElement | null) {
  const row = el?.closest("li");
  if (!row) return;
  const next = (row.nextElementSibling ?? row.previousElementSibling) as HTMLElement | null;
  if (row.contains(document.activeElement)) next?.querySelector<HTMLElement>("button, input")?.focus();
  row.inert = true;
}

export default function Courses() {
  const { courses, loading, run } = useData();
  const [params, setParams] = useSearchParams();
  const course = courses.find((c) => c.id === params.get("id")) ?? courses[0];
  const rowMotion = useRowMotion();
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);
  const panelIn = useTempoTransition(transition.panelIn);
  const panelOut = useTempoTransition(transition.panelOut);

  const addCourse = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const created = await run(
      () => createCourse({ code: text(f, "code"), title: text(f, "title"), term: text(f, "term") || null }),
      "Couldn’t add the course",
    );
    if (created) {
      form.reset();
      setParams({ id: created.id });
      toast.success(`${created.code} added`, "Add its deadlines on the right.");
    }
  };

  return (
    <main className="grid min-h-0 min-w-0 grid-cols-[300px_minmax(0,1fr)] gap-5 p-6">
      <ReducedMotionConfig>
        <section className="surface flex min-h-0 flex-col overflow-hidden">
          <header className="flex items-baseline justify-between px-5 pt-5 pb-3">
            <h1 className="text-[24px]">Courses</h1>
            <span className="text-[13px] text-ink-2 tabular-nums">{courses.length}</span>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-3">
            {!loading && courses.length === 0 && <p className="px-2 text-[14px] text-ink-2">No courses yet.</p>}
            {/* The selection glides between rows on spring.selection. */}
            <Highlight
              controlledItems
              value={course?.id ?? null}
              click={false}
              transition={spring.selection}
              className="inset-0 rounded-xl bg-accent"
            >
              <ul className="flex flex-col gap-0.5">
                <AnimatePresence mode="popLayout" initial={false}>
                  {courses.map((c) => {
                    const open = c.deadlines.filter((d) => !d.completed).length;
                    return (
                      <HighlightItem key={c.id} value={c.id} as={motion.li} {...rowMotion}>
                        <motion.button
                          type="button"
                          onClick={() => setParams({ id: c.id })}
                          aria-current={c.id === course?.id ? "true" : undefined}
                          initial={{ transform: "scale(1)" }}
                          whileTap={{ transform: `scale(${reduce ? 1 : scale.choice})` }}
                          transition={press}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-200 hover:bg-ink/[0.03]"
                        >
                          <span className="size-2.5 flex-none rounded-full" style={{ background: c.color }} />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="text-[14px] font-semibold">{c.code}</span>
                            <span className="truncate text-[12px] text-ink-2">{c.title}</span>
                          </span>
                          {open > 0 && <Badge tone="blue">{open} open</Badge>}
                        </motion.button>
                      </HighlightItem>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </Highlight>
          </div>
          <form className="flex flex-col gap-2 border-t border-separator p-4" onSubmit={addCourse}>
            <p className="section-label">Add course</p>
            <Input className={FIELD} name="code" placeholder="Code (CSCE 3420)" aria-label="Course code" required />
            <Input className={FIELD} name="title" placeholder="Title" aria-label="Course title" required />
            <Input className={FIELD} name="term" placeholder="Term (optional)" aria-label="Term" />
            <Button type="submit" variant="secondary">
              <Plus /> Add course
            </Button>
          </form>
        </section>

        <section className="relative min-h-0 overflow-y-auto">
          {/* Picking another course: the detail fades out into blur.panel, the next one in from it. */}
          <AnimatePresence mode="popLayout" initial={false}>
            {course ? (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 12, filter: blur.panel }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: panelIn }}
                exit={{ opacity: 0, filter: blur.panel, transition: panelOut }}
              >
                <CourseDetail course={course} />
              </motion.div>
            ) : (
              !loading && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: panelIn }}
                  exit={{ opacity: 0, transition: panelOut }}
                  className="surface flex h-full flex-col items-center justify-center gap-4 p-10 text-center"
                >
                  <p className="max-w-sm text-[15px] text-ink-2">
                    Add a course on the left, or let Claude build one from a syllabus.
                  </p>
                  <Button asChild>
                    <Link to="/dashboard/uploaded-syllabus">
                      <Upload /> Upload syllabus
                    </Link>
                  </Button>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </section>
      </ReducedMotionConfig>
    </main>
  );
}

function CourseDetail({ course }: { course: Course }) {
  const run = useData((s) => s.run);
  const [, setParams] = useSearchParams();
  const rowMotion = useRowMotion();
  const deadlines = [...course.deadlines].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const done = deadlines.filter((d) => d.completed).length;

  const patchDeadline = useData((s) => s.patchDeadline);
  const patch = (d: Deadline, b: Partial<Deadline>) => patchDeadline(d.id, d.title, b);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(
      () => updateCourse(course.id, { code: text(f, "code"), title: text(f, "title"), term: text(f, "term") || null }),
      "Couldn’t save course details",
    ).then((c) => c && toast.success("Course saved", `${c.code} is up to date.`));
  };

  const remove = async () => {
    if (!confirm(`Delete ${course.code} and its ${course.deadlines.length} deadlines? This can’t be undone.`)) return;
    if (await run(() => deleteCourse(course.id), `Couldn’t delete ${course.code}`)) {
      setParams({});
      toast.success(`${course.code} deleted`, "The course and its deadlines were removed.");
    }
  };

  const addRow = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await run(
      () =>
        addDeadline(course.id, {
          title: text(f, "title"),
          category: text(f, "category"),
          dueDate: text(f, "dueDate"),
          dueTime: text(f, "dueTime") || null,
          weight: numOrNull(text(f, "weight")),
        }),
      "Couldn’t add the deadline",
    );
    if (ok) {
      form.reset();
      (form.elements.namedItem("title") as HTMLInputElement | null)?.focus();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <form className="surface flex flex-col gap-4 p-5" onSubmit={save}>
        <div className="flex items-center gap-3">
          <span className="size-3.5 flex-none rounded-full" style={{ background: course.color }} />
          <h2 className="text-[22px]">{course.code}</h2>
          <span className="truncate text-[15px] text-ink-2">{course.title}</span>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className={LABEL}>
            Code
            <Input className={`${FIELD} w-36`} name="code" defaultValue={course.code} required />
          </label>
          <label className={`${LABEL} min-w-60 flex-1`}>
            Title
            <Input className={FIELD} name="title" defaultValue={course.title} required />
          </label>
          <label className={LABEL}>
            Term
            <Input className={`${FIELD} w-36`} name="term" defaultValue={course.term ?? ""} />
          </label>
          <Button type="submit">Save</Button>
          <Button type="button" variant="destructive" onClick={remove}>
            <Trash2 /> Delete
          </Button>
        </div>
        {!!course.gradingWeights?.length && (
          <div className="flex flex-wrap items-center gap-2 border-t border-separator pt-4">
            <span className="section-label mr-1">Grading</span>
            {course.gradingWeights.map((w) => (
              <span key={w.category} className="rounded-full bg-canvas px-3 py-1 text-[13px] text-ink-2">
                {w.category} <span className="font-semibold text-ink">{w.weight}%</span>
              </span>
            ))}
          </div>
        )}
      </form>

      <section className="surface flex flex-col p-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-[17px]">Deadlines</h3>
          <span className="text-[13px] text-ink-2 tabular-nums">
            {done} of {deadlines.length} done
          </span>
        </div>
        <div className={`${ROW} border-b border-separator pb-2`} aria-hidden>
          <span />
          {["Title", "Category", "Due", "Time", "Weight", "Source"].map((h) => (
            <span key={h} className="section-label px-2 text-[11px]">
              {h}
            </span>
          ))}
        </div>
        <ul className="flex flex-col">
          <AnimatePresence mode="popLayout" initial={false}>
            {deadlines.map((d) => (
              <motion.li
                key={d.id}
                {...rowMotion}
                className={`${ROW} border-b border-separator py-1 ${d.completed ? "text-ink-2" : ""}`}
              >
                <DoneCheckbox
                  checked={d.completed}
                  onChange={(v) => patch(d, { completed: v })}
                  label={`Mark ${d.title} complete`}
                />
                <Cell
                  value={d.title}
                  required
                  aria-label="Title"
                  className={d.completed ? "text-ink-2 line-through" : ""}
                  onSave={(v) => patch(d, { title: v })}
                />
                <select
                  className={`${SELECT} h-8 w-full rounded-lg border-transparent bg-transparent`}
                  value={d.category}
                  aria-label="Category"
                  onChange={(e) => patch(d, { category: e.target.value })}
                >
                  <CategoryOptions current={d.category} />
                </select>
                <Cell type="date" value={d.dueDate} required aria-label="Due date" onSave={(v) => patch(d, { dueDate: v })} />
                <Cell type="time" value={d.dueTime ?? ""} aria-label="Due time" onSave={(v) => patch(d, { dueTime: v || null })} />
                <Cell
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={d.weight?.toString() ?? ""}
                  aria-label="Weight"
                  onSave={(v) => patch(d, { weight: numOrNull(v) })}
                />
                <span className="px-1">
                  <Badge tone={SOURCE_TONE[d.source] ?? "gray"}>{d.source}</Badge>
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${d.title}`}
                  onClick={(e) => {
                    leave(e.currentTarget);
                    run(() => deleteDeadline(d.id), `Couldn’t delete “${d.title}”`);
                  }}
                >
                  <X />
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {deadlines.length === 0 && <p className="py-6 text-center text-[14px] text-ink-2">No deadlines yet.</p>}

        <form className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-canvas p-2.5" onSubmit={addRow}>
          <Input className={`${FIELD} min-w-48 flex-1`} name="title" placeholder="New deadline" aria-label="New deadline title" required />
          <select className={SELECT} name="category" aria-label="New deadline category" defaultValue="assignment">
            <CategoryOptions />
          </select>
          <Input className={`${FIELD} w-40`} type="date" name="dueDate" aria-label="New deadline date" required />
          <Input className={`${FIELD} w-28`} type="time" name="dueTime" aria-label="New deadline time" />
          <Input className={`${FIELD} w-24`} type="number" min={0} max={100} step="any" name="weight" placeholder="Wt %" aria-label="New deadline weight" />
          <Button type="submit">
            <Plus /> Add
          </Button>
        </form>
      </section>
    </div>
  );
}

/** Inline-editable input that saves on blur when the value changed. */
function Cell({
  value,
  onSave,
  className,
  ...props
}: { value: string; onSave: (v: string) => void } & Omit<ComponentProps<"input">, "value">) {
  return (
    <Input
      {...props}
      className={`${CELL} ${className ?? ""}`}
      defaultValue={value}
      onBlur={(e) => {
        const v = e.target.value;
        if (v === value) return;
        if (props.required && !v.trim()) e.target.value = value;
        else onSave(v);
      }}
    />
  );
}
