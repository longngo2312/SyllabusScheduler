import type { Course, Deadline } from "@/@types/models";
import Corners from "@/components/ui/Corners";
import { Button } from "@/components/ui/button";
import { CategoryOptions, FIELD, SELECT } from "@/components/ui/fields";
import { Input } from "@/components/ui/input";
import {
  addDeadline,
  createCourse,
  deleteCourse,
  deleteDeadline,
  updateCourse,
  updateDeadline,
} from "@/services/api";
import { useData } from "@/store/dataStore";
import { toast } from "@/store/toastStore";
import type { ComponentProps, FormEvent } from "react";
import { Link, useSearchParams } from "react-router";

const CELL = "h-8 border-transparent bg-transparent px-1.5 hover:border-input focus-visible:bg-background";
const TH = "px-1.5 py-2 text-left text-[11px] font-normal tracking-widest text-neutral-600 uppercase";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

export default function Courses() {
  const { courses, loading, run } = useData();
  const [params, setParams] = useSearchParams();
  const course = courses.find((c) => c.id === params.get("id")) ?? courses[0];

  const addCourse = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const created = await run(() =>
      createCourse({
        code: text(f, "code"),
        title: text(f, "title"),
        term: text(f, "term") || null,
      }),
      "Couldn’t add the course",
    );
    if (created) {
      form.reset();
      setParams({ id: created.id });
    }
  };

  return (
    <main className="grid min-h-0 min-w-0 grid-cols-[260px_minmax(0,1fr)]">
      <section className="flex min-h-0 flex-col gap-4 overflow-y-auto border-r px-5 py-[18px]">
        <h2 className="text-[30px]">Courses</h2>
        <div className="flex flex-col gap-0.5">
          {courses.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setParams({ id: c.id })}
              className={`flex flex-col items-start px-2.5 py-2 text-left ${c.id === course?.id ? "bg-steel-100" : "hover:bg-neutral-100"}`}
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                <span className="size-[9px] flex-none" style={{ background: c.color }} />
                {c.code}
              </span>
              <span className="truncate text-xs text-neutral-700">
                {c.title} · {c.deadlines.filter((d) => !d.completed).length} open
              </span>
            </button>
          ))}
          {!loading && courses.length === 0 && (
            <p className="text-sm text-muted-foreground">No courses yet.</p>
          )}
        </div>
        <form className="flex flex-col gap-2 border-t pt-4" onSubmit={addCourse}>
          <h4 className="text-base">Add course</h4>
          <Input className={FIELD} name="code" placeholder="Code (CSCE 3420)" aria-label="Course code" required />
          <Input className={FIELD} name="title" placeholder="Title" aria-label="Course title" required />
          <Input className={FIELD} name="term" placeholder="Term (optional)" aria-label="Term" />
          <Button type="submit" variant="outline">
            + Add course
          </Button>
        </form>
      </section>

      <section className="min-h-0 overflow-y-auto px-7 py-[18px]">
        {course ? (
          <CourseDetail key={course.id} course={course} />
        ) : (
          !loading && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-muted-foreground">
                Add a course on the left, or let Claude build one from a syllabus.
              </p>
              <Button asChild className="relative h-9 px-4">
                <Link to="/dashboard/uploaded-syllabus">
                  <Corners />+ Upload syllabus
                </Link>
              </Button>
            </div>
          )
        )}
      </section>
    </main>
  );
}

function CourseDetail({ course }: { course: Course }) {
  const run = useData((s) => s.run);
  const [, setParams] = useSearchParams();
  const deadlines = [...course.deadlines].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  // Optimistic: show the change now; run() reloads afterwards, which reverts it if the request failed.
  const patch = (d: Deadline, b: Partial<Deadline>) => {
    useData.setState((s) => ({
      courses: s.courses.map((c) => ({
        ...c,
        deadlines: c.deadlines.map((x) => (x.id === d.id ? { ...x, ...b } : x)),
      })),
    }));
    return run(() => updateDeadline(d.id, b), `Couldn’t update “${d.title}”`);
  };

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(() =>
      updateCourse(course.id, {
        code: text(f, "code"),
        title: text(f, "title"),
        term: text(f, "term") || null,
      }),
      "Couldn’t save course details",
    ).then((c) => c && toast.success("Course saved", `${c.code} is up to date.`));
  };

  const remove = async () => {
    if (!confirm(`Delete ${course.code} and its ${course.deadlines.length} deadlines? This can’t be undone.`))
      return;
    if (await run(() => deleteCourse(course.id), `Couldn’t delete ${course.code}`)) {
      setParams({});
      toast.success(`${course.code} deleted`, "The course and its deadlines were removed.");
    }
  };

  const addRow = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await run(() =>
      addDeadline(course.id, {
        title: text(f, "title"),
        category: text(f, "category"),
        dueDate: text(f, "dueDate"),
        dueTime: text(f, "dueTime") || null,
        weight: numOrNull(text(f, "weight")),
      }),
      "Couldn’t add the deadline",
    );
    if (ok) form.reset();
  };

  return (
    <div className="flex flex-col gap-6">
      <form className="flex flex-wrap items-end gap-3" onSubmit={save}>
        <span className="mb-2.5 size-3 flex-none" style={{ background: course.color }} />
        <label className="flex flex-col gap-1 text-xs text-foreground/70">
          Code
          <Input className={`${FIELD} w-32`} name="code" defaultValue={course.code} required />
        </label>
        <label className="flex min-w-60 flex-1 flex-col gap-1 text-xs text-foreground/70">
          Title
          <Input className={FIELD} name="title" defaultValue={course.title} required />
        </label>
        <label className="flex flex-col gap-1 text-xs text-foreground/70">
          Term
          <Input className={`${FIELD} w-36`} name="term" defaultValue={course.term ?? ""} />
        </label>
        <Button type="submit">Save</Button>
        <Button type="button" variant="destructive" onClick={remove}>
          Delete course
        </Button>
      </form>

      {!!course.gradingWeights?.length && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-[11px] tracking-widest text-neutral-600 uppercase">Grading</span>
          {course.gradingWeights.map((w) => (
            <span key={w.category} className="border px-2 py-0.5">
              {w.category} <span className="font-medium">{w.weight}%</span>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h4 className="text-lg">Deadlines</h4>
        <table className="w-full border-collapse text-sm">
          <thead className="border-b">
            <tr>
              <th className={`${TH} w-8`}>
                <span className="sr-only">Done</span>
              </th>
              <th className={TH}>Title</th>
              <th className={`${TH} w-32`}>Category</th>
              <th className={`${TH} w-40`}>Due</th>
              <th className={`${TH} w-28`}>Time</th>
              <th className={`${TH} w-20`}>Weight %</th>
              <th className={`${TH} w-20`}>Source</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {deadlines.map((d) => (
              <tr key={d.id} className={`border-b border-foreground/8 ${d.completed ? "text-neutral-500" : ""}`}>
                <td className="px-1.5">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={d.completed}
                    aria-label={`Mark ${d.title} complete`}
                    onChange={(e) => patch(d, { completed: e.target.checked })}
                  />
                </td>
                <td>
                  <Cell
                    value={d.title}
                    required
                    aria-label="Title"
                    className={d.completed ? "line-through" : ""}
                    onSave={(v) => patch(d, { title: v })}
                  />
                </td>
                <td>
                  <select
                    className={`${SELECT} w-full border-transparent bg-transparent hover:border-input`}
                    value={d.category}
                    aria-label="Category"
                    onChange={(e) => patch(d, { category: e.target.value })}
                  >
                    <CategoryOptions current={d.category} />
                  </select>
                </td>
                <td>
                  <Cell type="date" value={d.dueDate} required aria-label="Due date" onSave={(v) => patch(d, { dueDate: v })} />
                </td>
                <td>
                  <Cell type="time" value={d.dueTime ?? ""} aria-label="Due time" onSave={(v) => patch(d, { dueTime: v || null })} />
                </td>
                <td>
                  <Cell
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    value={d.weight?.toString() ?? ""}
                    aria-label="Weight"
                    onSave={(v) => patch(d, { weight: numOrNull(v) })}
                  />
                </td>
                <td className="px-1.5 text-xs text-neutral-700">{d.source}</td>
                <td>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${d.title}`}
                    onClick={() => run(() => deleteDeadline(d.id), `Couldn’t delete “${d.title}”`)}
                  >
                    ×
                  </Button>
                </td>
              </tr>
            ))}
            {deadlines.length === 0 && (
              <tr>
                <td colSpan={8} className="py-4 text-center text-muted-foreground">
                  No deadlines yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <form className="flex flex-wrap items-center gap-2 pt-2" onSubmit={addRow}>
          <Input className={`${FIELD} min-w-48 flex-1`} name="title" placeholder="New deadline" aria-label="New deadline title" required />
          <select className={SELECT} name="category" aria-label="New deadline category" defaultValue="assignment">
            <CategoryOptions />
          </select>
          <Input className={`${FIELD} w-40`} type="date" name="dueDate" aria-label="New deadline date" required />
          <Input className={`${FIELD} w-28`} type="time" name="dueTime" aria-label="New deadline time" />
          <Input className={`${FIELD} w-24`} type="number" min={0} max={100} step="any" name="weight" placeholder="Wt %" aria-label="New deadline weight" />
          <Button type="submit" variant="outline">
            + Add
          </Button>
        </form>
      </div>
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

