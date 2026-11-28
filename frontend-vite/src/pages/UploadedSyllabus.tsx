import type { Syllabus, SyllabusDraft } from "@/@types/models";
import Corners from "@/components/ui/Corners";
import { Button } from "@/components/ui/button";
import { CategoryOptions, FIELD, SELECT } from "@/components/ui/fields";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { confirmSyllabus, errMsg, saveDraft, uploadSyllabus } from "@/services/api";
import { reportError, useData } from "@/store/dataStore";
import { toast } from "@/store/toastStore";
import { FileUp, LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

const MAX_BYTES = 20 * 1024 * 1024;
const LABEL = "flex flex-col gap-1 text-xs text-foreground/70";
const TH = "px-1 py-2 text-left text-[11px] font-normal tracking-widest text-neutral-600 uppercase";

type Rows = "deadlines" | "gradingWeights";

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
      setDraft(s.status === "failed" ? null : s.draft);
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
  const removeRow = (key: Rows, i: number) =>
    edit((d) => ({ ...d, [key]: d[key].filter((_, j) => j !== i) }));

  const persist = async (mode: "save" | "confirm") => {
    if (!syllabus || !draft) return;
    setBusy(mode);
    try {
      await saveDraft(syllabus.id, draft);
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

  return (
    <main className="min-h-0 min-w-0 overflow-y-auto px-7 py-[18px]">
      <header className="mb-6 flex items-baseline gap-4">
        <h2 className="text-[30px]">{draft ? "Review syllabus" : "Upload syllabus"}</h2>
        {draft && (
          <span className="truncate text-sm text-neutral-700">
            {syllabus?.filename} · check what Claude pulled out, fix anything wrong, then confirm.
          </span>
        )}
      </header>

      {busy === "upload" ? (
        <div className="relative flex h-72 max-w-2xl flex-col items-center justify-center gap-3 border" role="status">
          <Corners />
          <LoaderCircle className="size-8 animate-spin text-primary" />
          <p className="font-heading text-lg font-semibold">Claude is reading {filename}…</p>
          <p className="text-sm text-muted-foreground">Pulling out dates, grading weights and policies.</p>
        </div>
      ) : !draft ? (
        <div className="flex max-w-2xl flex-col gap-3">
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
            className={`relative flex h-72 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50 ${dragging ? "border-primary bg-steel-100" : "border-border hover:bg-neutral-100"}`}
          >
            <Corners />
            <input
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <FileUp className="size-8 text-steel-700" />
            <span className="font-heading text-lg font-semibold">
              Drop a syllabus PDF here, or click to browse
            </span>
            <span className="text-sm text-muted-foreground">PDF, up to 20 MB</span>
          </label>
          {error && <Alert title={error.title}>{error.message}</Alert>}
        </div>
      ) : (
        <form className="flex max-w-5xl flex-col gap-8" onSubmit={onConfirm}>
          <section className="flex flex-col gap-3">
            <h4 className="text-lg">Course</h4>
            <div className="flex flex-wrap gap-3">
              <label className={LABEL}>
                Code
                <Input className={`${FIELD} w-36`} value={draft.course.code} onChange={(e) => setCourse("code", e.target.value)} required />
              </label>
              <label className={`${LABEL} min-w-64 flex-1`}>
                Title
                <Input className={FIELD} value={draft.course.title} onChange={(e) => setCourse("title", e.target.value)} required />
              </label>
              <label className={LABEL}>
                Term
                <Input className={`${FIELD} w-40`} value={draft.course.term} onChange={(e) => setCourse("term", e.target.value)} />
              </label>
            </div>
          </section>

          <section className="flex max-w-md flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <h4 className="text-lg">Grading weights</h4>
              <span className={`text-xs ${weightTotal === 100 ? "text-neutral-700" : "text-destructive"}`}>
                Total {weightTotal}%
              </span>
            </div>
            {draft.gradingWeights.map((w, i) => (
              <div key={i} className="flex gap-2">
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
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${w.category}`} onClick={() => removeRow("gradingWeights", i)}>
                  ×
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() => edit((d) => ({ ...d, gradingWeights: [...d.gradingWeights, { category: "", weight: 0 }] }))}
            >
              + Add weight
            </Button>
          </section>

          <section className="flex flex-col gap-2">
            <h4 className="text-lg">Deadlines ({draft.deadlines.length})</h4>
            <table className="w-full border-collapse text-sm">
              <thead className="border-b">
                <tr>
                  <th className={TH}>Title</th>
                  <th className={`${TH} w-32`}>Category</th>
                  <th className={`${TH} w-40`}>Due</th>
                  <th className={`${TH} w-28`}>Time</th>
                  <th className={`${TH} w-24`}>Weight %</th>
                  <th className={`${TH} w-12`}>Page</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {draft.deadlines.map((d, i) => (
                  <tr key={i} className="border-b border-foreground/8">
                    <td className="px-1 py-1">
                      <Input className={FIELD} value={d.title} aria-label="Title" onChange={(e) => setRow("deadlines", i, { title: e.target.value })} required />
                    </td>
                    <td className="px-1">
                      <select className={`${SELECT} w-full`} value={d.category} aria-label="Category" onChange={(e) => setRow("deadlines", i, { category: e.target.value })}>
                        <CategoryOptions current={d.category} />
                      </select>
                    </td>
                    <td className="px-1">
                      <Input className={FIELD} type="date" value={d.dueDate} aria-label="Due date" onChange={(e) => setRow("deadlines", i, { dueDate: e.target.value })} required />
                    </td>
                    <td className="px-1">
                      <Input className={FIELD} type="time" value={d.dueTime ?? ""} aria-label="Due time" onChange={(e) => setRow("deadlines", i, { dueTime: e.target.value || null })} />
                    </td>
                    <td className="px-1">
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
                    </td>
                    <td className="px-1 text-xs text-neutral-700">{d.page ? `p.${d.page}` : "—"}</td>
                    <td>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${d.title}`} onClick={() => removeRow("deadlines", i)}>
                        ×
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() =>
                edit((d) => ({
                  ...d,
                  deadlines: [...d.deadlines, { title: "", category: "assignment", dueDate: "", dueTime: null, weight: null }],
                }))
              }
            >
              + Add deadline
            </Button>
          </section>

          <footer className="sticky bottom-0 flex items-center gap-3 border-t bg-background py-4">
            {saved && <span className="text-sm text-neutral-700">Draft saved.</span>}
            <Button type="button" variant="ghost" className="ml-auto" onClick={reset} disabled={!!busy}>
              Start over
            </Button>
            <Button type="button" variant="outline" className="h-9 px-4" onClick={() => persist("save")} disabled={!!busy}>
              {busy === "save" ? "Saving…" : "Save draft"}
            </Button>
            <Button type="submit" className="relative h-9 px-4" disabled={!!busy}>
              <Corners />
              {busy === "confirm" ? "Confirming…" : "Confirm & add to calendar →"}
            </Button>
          </footer>
        </form>
      )}
    </main>
  );
}
