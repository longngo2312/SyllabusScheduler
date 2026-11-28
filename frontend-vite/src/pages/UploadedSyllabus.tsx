import type { Syllabus, SyllabusDraft } from "@/@types/models";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge, CategoryOptions, FIELD, SELECT } from "@/components/ui/fields";
import { Input } from "@/components/ui/input";
import { confirmSyllabus, errMsg, saveDraft, uploadSyllabus } from "@/services/api";
import { reportError, useData } from "@/store/dataStore";
import { toast } from "@/store/toastStore";
import { ShimmeringText } from "@animate-ui/react/primitives/texts/shimmering";
import {
  blur,
  ReducedMotionConfig,
  shift,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { Check, FileText, FileUp, LoaderCircle, Plus, RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

const MAX_BYTES = 20 * 1024 * 1024;
const LABEL = "flex flex-col gap-1.5 text-[13px] font-semibold text-ink";
// Review rows: title · category · due · time · weight · page · remove
const ROW = "grid grid-cols-[minmax(0,1fr)_130px_150px_132px_80px_44px_36px] items-center gap-2";

type Rows = "deadlines" | "gradingWeights";
// Draft rows carry a client-side key so the list can animate them; stripped before saving.
type Keyed = { _k?: string };
const withKeys = (d: SyllabusDraft): SyllabusDraft => ({
  ...d,
  deadlines: d.deadlines.map((r) => ({ ...r, _k: crypto.randomUUID() })),
  gradingWeights: d.gradingWeights.map((r) => ({ ...r, _k: crypto.randomUUID() })),
});
const stripKeys = (d: SyllabusDraft): SyllabusDraft => ({
  ...d,
  deadlines: d.deadlines.map(({ _k, ...r }: (typeof d.deadlines)[number] & Keyed) => r),
  gradingWeights: d.gradingWeights.map(({ _k, ...r }: (typeof d.gradingWeights)[number] & Keyed) => r),
});
const keyOf = (r: object) => (r as Keyed)._k;

export default function UploadedSyllabus() {
  const [syllabus, setSyllabus] = useState<Syllabus | null>(null);
  const [draft, setDraft] = useState<SyllabusDraft | null>(null);
  const [busy, setBusy] = useState<"upload" | "save" | "confirm" | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [filename, setFilename] = useState("");
  const load = useData((s) => s.load);
  const navigate = useNavigate();

  const panelIn = useTempoTransition(transition.panelIn);
  const panelOut = useTempoTransition(transition.panelOut);
  const pop = useTempoTransition(spring.pop);
  const swap = useTempoTransition(transition.swap);
  const reflow = useTempoTransition(spring.reflow);
  const fade = useTempoTransition(transition.fade);

  const upload = async (file?: File) => {
    if (!file) return;
    if (file.type !== "application/pdf")
      return setError({ title: "That isn’t a PDF", message: `“${file.name}” can’t be read. Export the syllabus as a PDF and try again.` });
    if (file.size > MAX_BYTES)
      return setError({ title: "That file is too large", message: "Syllabus PDFs must be 20 MB or smaller." });
    setError(null);
    setFilename(file.name);
    setBusy("upload");
    try {
      const s = await uploadSyllabus(file);
      setSyllabus(s);
      setDraft(s.status === "failed" || !s.draft ? null : withKeys(s.draft));
      if (s.status === "failed")
        setError({
          title: "Claude couldn’t read this syllabus",
          message: `${s.error ?? "The extraction failed."} Try a text-based PDF (not a scan), or add the course by hand on the Courses page.`,
        });
    } catch (e) {
      setError({ title: "Upload failed", message: errMsg(e) });
    } finally {
      setBusy(null);
    }
  };

  const reset = () => {
    setSyllabus(null);
    setDraft(null);
    setError(null);
    setSaved(false);
  };

  // Draft editing helpers
  const edit = (fn: (d: SyllabusDraft) => SyllabusDraft) => {
    setSaved(false);
    setDraft((d) => d && fn(d));
  };
  const setCourse = (k: keyof SyllabusDraft["course"], v: string) =>
    edit((d) => ({ ...d, course: { ...d.course, [k]: v } }));
  const setRow = (key: Rows, i: number, patch: object) =>
    edit((d) => ({ ...d, [key]: d[key].map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const removeRow = (key: Rows, i: number, el: HTMLElement) => {
    // A17: the row leaving hands focus to its neighbour and can't be tabbed to.
    const row = el.closest("li");
    if (row) {
      const next = (row.nextElementSibling ?? row.previousElementSibling) as HTMLElement | null;
      next?.querySelector<HTMLElement>("input")?.focus();
      row.inert = true;
    }
    edit((d) => ({ ...d, [key]: d[key].filter((_, j) => j !== i) }));
  };

  const persist = async (mode: "save" | "confirm") => {
    if (!syllabus || !draft) return;
    setBusy(mode);
    try {
      await saveDraft(syllabus.id, stripKeys(draft));
      if (mode === "save") return setSaved(true);
      const course = await confirmSyllabus(syllabus.id);
      await load();
      toast.success(`${course.code} added`, `${draft.deadlines.length} deadlines are on your calendar.`);
      navigate("/dashboard");
    } catch (e) {
      reportError(mode === "save" ? "Couldn’t save the draft" : "Couldn’t confirm the syllabus", e);
    } finally {
      setBusy(null);
    }
  };

  const onConfirm = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    persist("confirm");
  };

  const weightTotal = draft?.gradingWeights.reduce((s, w) => s + (Number(w.weight) || 0), 0) ?? 0;
  const phase = busy === "upload" ? "reading" : draft ? "review" : "pick";

  // Rows: added ones rise out of blur.surface, removed ones fade, the rest close the gap.
  const rowMotion = {
    layout: "position" as const,
    initial: { opacity: 0, y: 12, filter: blur.surface },
    animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { ...reflow, opacity: fade, filter: fade } },
    exit: { opacity: 0, scale: 0.96, transition: fade },
    transition: reflow,
  };

  return (
    <main className="min-h-0 min-w-0 overflow-y-auto p-6">
      <ReducedMotionConfig>
        <header className="mb-5 flex flex-wrap items-center gap-3">
          <h1 className="text-[30px]">{draft ? "Review syllabus" : "Upload syllabus"}</h1>
          {draft && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-[13px] font-medium shadow-card">
                <FileText className="size-3.5 text-ignition" aria-hidden />
                {syllabus?.filename}
              </span>
              <span className="text-[14px] text-ink-2">Check what Claude pulled out, fix anything wrong, then confirm.</span>
            </>
          )}
        </header>

        {/* The three phases are steps of a flow: the leaving one slides toward the start into blur.panel. */}
        <AnimatePresence mode="wait" initial={false}>
          {phase === "reading" && (
            <motion.div
              key="reading"
              initial={{ opacity: 0, x: shift.step, filter: blur.panel }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: panelIn }}
              exit={{ opacity: 0, x: -shift.step, filter: blur.panel, transition: panelOut }}
              className="surface flex h-80 max-w-2xl flex-col items-center justify-center gap-3"
              role="status"
            >
              <span className="grid size-14 place-items-center rounded-full bg-signal-blue-bg text-ignition">
                {/* Under reduced motion the spinner pulses instead of turning (A4). */}
                <LoaderCircle className="size-7 animate-spin motion-reduce:animate-pulse" aria-hidden />
              </span>
              <ReadingLabel text={`Claude is reading ${filename}…`} />
              <p className="text-[14px] text-ink-2">Pulling out dates, grading weights and policies.</p>
            </motion.div>
          )}

          {phase === "pick" && (
            <motion.div
              key="pick"
              initial={{ opacity: 0, x: -shift.step, filter: blur.panel }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: panelIn }}
              exit={{ opacity: 0, x: -shift.step, filter: blur.panel, transition: panelOut }}
              className="flex max-w-2xl flex-col gap-3"
            >
              <div className="surface p-3">
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    upload(e.dataTransfer.files[0]);
                  }}
                  className={`flex h-72 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed transition-colors duration-200 has-focus-visible:ring-3 has-focus-visible:ring-ignition/30 ${dragging ? "border-ignition bg-signal-blue-bg" : "border-separator hover:border-control-line/60 hover:bg-canvas"}`}
                >
                  <input
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    onChange={(e) => {
                      upload(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  {/* The icon lifts toward the file being dragged over (spring.pop). */}
                  <motion.span
                    animate={{ y: dragging ? -6 : 0, transition: pop }}
                    className="mb-1 grid size-14 place-items-center rounded-full bg-signal-blue-bg text-ignition"
                  >
                    <FileUp className="size-7" aria-hidden />
                  </motion.span>
                  <span className="text-[17px] font-semibold">
                    {dragging ? "Drop it here" : "Drop a syllabus PDF here, or click to browse"}
                  </span>
                  <span className="text-[14px] text-ink-2">PDF, up to 20 MB</span>
                </label>
              </div>
              {error && <Alert title={error.title}>{error.message}</Alert>}
            </motion.div>
          )}

          {phase === "review" && draft && (
            <motion.form
              key="review"
              initial={{ opacity: 0, x: shift.step, filter: blur.panel }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: panelIn }}
              exit={{ opacity: 0, x: -shift.step, filter: blur.panel, transition: panelOut }}
              className="flex max-w-5xl flex-col gap-5"
              onSubmit={onConfirm}
            >
              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                <section className="surface flex flex-col gap-4 p-5">
                  <h2 className="text-[17px]">Course</h2>
                  <div className="flex flex-wrap gap-3">
                    <label className={LABEL}>
                      Code
                      <Input className={`${FIELD} w-36`} value={draft.course.code} onChange={(e) => setCourse("code", e.target.value)} required />
                    </label>
                    <label className={`${LABEL} min-w-56 flex-1`}>
                      Title
                      <Input className={FIELD} value={draft.course.title} onChange={(e) => setCourse("title", e.target.value)} required />
                    </label>
                    <label className={LABEL}>
                      Term
                      <Input className={`${FIELD} w-40`} value={draft.course.term} onChange={(e) => setCourse("term", e.target.value)} />
                    </label>
                  </div>
                </section>

                <section className="surface flex flex-col gap-3 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px]">Grading weights</h2>
                    <Badge tone={weightTotal === 100 ? "green" : "amber"}>
                      <span className="tabular-nums">Total {weightTotal}%</span>
                    </Badge>
                  </div>
                  <ul className="flex flex-col gap-2">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {draft.gradingWeights.map((w, i) => (
                        <motion.li key={keyOf(w) ?? i} {...rowMotion} className="flex gap-2">
                          <Input className={FIELD} value={w.category} aria-label="Category" onChange={(e) => setRow("gradingWeights", i, { category: e.target.value })} required />
                          <Input
                            className={`${FIELD} w-24`}
                            type="number"
                            min={0}
                            max={100}
                            step="any"
                            value={w.weight}
                            aria-label="Weight %"
                            onChange={(e) => setRow("gradingWeights", i, { weight: Number(e.target.value) })}
                            required
                          />
                          <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${w.category}`} onClick={(e) => removeRow("gradingWeights", i, e.currentTarget)}>
                            <X />
                          </Button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="self-start"
                    onClick={() => edit((d) => ({ ...d, gradingWeights: [...d.gradingWeights, { category: "", weight: 0, _k: crypto.randomUUID() } as (typeof d.gradingWeights)[number]] }))}
                  >
                    <Plus /> Add weight
                  </Button>
                </section>
              </div>

              <section className="surface flex flex-col gap-2 p-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[17px]">Deadlines</h2>
                  <span className="text-[13px] text-ink-2 tabular-nums">{draft.deadlines.length} found</span>
                </div>
                <div className={`${ROW} border-b border-separator pb-2`} aria-hidden>
                  {["Title", "Category", "Due", "Time", "Weight", "Page"].map((h) => (
                    <span key={h} className="section-label px-1 text-[11px]">
                      {h}
                    </span>
                  ))}
                </div>
                <ul className="flex flex-col gap-1.5">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {draft.deadlines.map((d, i) => (
                      <motion.li key={keyOf(d) ?? i} {...rowMotion} className={ROW}>
                        <Input className={FIELD} value={d.title} aria-label="Title" onChange={(e) => setRow("deadlines", i, { title: e.target.value })} required />
                        <select className={`${SELECT} w-full`} value={d.category} aria-label="Category" onChange={(e) => setRow("deadlines", i, { category: e.target.value })}>
                          <CategoryOptions current={d.category} />
                        </select>
                        <Input className={FIELD} type="date" value={d.dueDate} aria-label="Due date" onChange={(e) => setRow("deadlines", i, { dueDate: e.target.value })} required />
                        <Input className={FIELD} type="time" value={d.dueTime ?? ""} aria-label="Due time" onChange={(e) => setRow("deadlines", i, { dueTime: e.target.value || null })} />
                        <Input
                          className={FIELD}
                          type="number"
                          min={0}
                          max={100}
                          step="any"
                          value={d.weight ?? ""}
                          aria-label="Weight %"
                          onChange={(e) => setRow("deadlines", i, { weight: e.target.value === "" ? null : Number(e.target.value) })}
                        />
                        <span className="px-1 font-mono text-[12px] text-ink-2">{d.page ? `p.${d.page}` : "—"}</span>
                        <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${d.title || "deadline"}`} onClick={(e) => removeRow("deadlines", i, e.currentTarget)}>
                          <X />
                        </Button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-1 self-start"
                  onClick={() =>
                    edit((d) => ({
                      ...d,
                      deadlines: [
                        ...d.deadlines,
                        { title: "", category: "assignment", dueDate: "", dueTime: null, weight: null, _k: crypto.randomUUID() } as (typeof d.deadlines)[number],
                      ],
                    }))
                  }
                >
                  <Plus /> Add deadline
                </Button>
              </section>

              <footer className="surface sticky bottom-0 flex items-center gap-3 px-4 py-3 shadow-float">
                {/* "Draft saved" swaps in through a light blur; the live region is always mounted (A17). */}
                <span role="status" className="text-[14px] text-signal-green-fg">
                  <AnimatePresence initial={false}>
                    {saved && (
                      <motion.span
                        className="inline-flex items-center gap-1.5"
                        initial={{ opacity: 0, filter: blur.icon }}
                        animate={{ opacity: 1, filter: "blur(0px)", transition: swap }}
                        exit={{ opacity: 0, filter: blur.icon, transition: swap }}
                      >
                        <Check className="size-4" aria-hidden /> Draft saved
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <Button type="button" variant="ghost" className="ml-auto" onClick={reset} disabled={!!busy}>
                  <RotateCcw /> Start over
                </Button>
                <Button type="button" variant="outline" onClick={() => persist("save")} disabled={!!busy}>
                  {busy === "save" ? "Saving…" : "Save draft"}
                </Button>
                <Button type="submit" disabled={!!busy}>
                  {busy === "confirm" ? (
                    <>
                      <LoaderCircle className="animate-spin motion-reduce:animate-pulse" /> Confirming…
                    </>
                  ) : (
                    <>
                      <Check /> Confirm & add to calendar
                    </>
                  )}
                </Button>
              </footer>
            </motion.form>
          )}
        </AnimatePresence>
      </ReducedMotionConfig>
    </main>
  );
}

/** A glint runs across the label while Claude reads; plain text under reduced motion (A4). */
function ReadingLabel({ text }: { text: string }) {
  const reduce = useShouldReduceMotion();
  if (reduce) return <p className="text-[17px] font-semibold">{text}</p>;
  return (
    <ShimmeringText
      text={text}
      duration={1.4}
      color="var(--color-ink)"
      shimmeringColor="var(--color-ignition)"
      className="text-[17px] font-semibold"
    />
  );
}
