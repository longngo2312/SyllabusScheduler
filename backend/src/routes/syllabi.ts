// Benjamin Martinez

import Anthropic from "@anthropic-ai/sdk";
import { Router, type Response } from "express";
import multer from "multer";
import { getStore } from "../db/store.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import type { SyllabusDraft } from "../types.js";

const router = Router();
router.use(requireAuth);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
const fail = (res: Response, status: number, message: string) => res.status(status).json({ message, error: message });

function normalizeDraft(raw: unknown, fallbackTitle: string): SyllabusDraft {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const c = o.course && typeof o.course === "object" ? (o.course as Record<string, unknown>) : {};
  const numOrNull = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  return {
    course: {
      code: typeof c.code === "string" ? c.code.trim() : "",
      title: typeof c.title === "string" && c.title.trim() ? c.title.trim() : fallbackTitle,
      term: typeof c.term === "string" ? c.term.trim() : "",
    },
    gradingWeights: Array.isArray(o.gradingWeights)
      ? o.gradingWeights.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((g) => ({ category: typeof g.category === "string" ? g.category : "", weight: Number(g.weight) || 0 }))
      : [],
    deadlines: Array.isArray(o.deadlines)
      ? o.deadlines.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((d) => ({
            title: typeof d.title === "string" ? d.title : "",
            category: typeof d.category === "string" ? d.category : "other",
            dueDate: typeof d.dueDate === "string" ? d.dueDate : "",
            dueTime: typeof d.dueTime === "string" && d.dueTime.trim() ? d.dueTime.trim() : null,
            weight: numOrNull(d.weight),
            page: numOrNull(d.page),
          }))
      : [],
    policies: Array.isArray(o.policies)
      ? o.policies.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((p) => ({ kind: typeof p.kind === "string" ? p.kind : "policy", text: typeof p.text === "string" ? p.text : "", page: numOrNull(p.page) }))
      : [],
  };
}

async function extractSyllabusFromPdf(pdfBuffer: Buffer, filename: string): Promise<SyllabusDraft> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not configured");
  const client = new Anthropic({ apiKey });
  const schema = "{\"course\":{\"code\":\"string\",\"title\":\"string\",\"term\":\"string\"},\"gradingWeights\":[{\"category\":\"string\",\"weight\":number}],\"deadlines\":[{\"title\":\"string\",\"category\":\"exam|project|quiz|assignment|reading|other\",\"dueDate\":\"YYYY-MM-DD\",\"dueTime\":\"HH:MM or null\",\"weight\":number or null,\"page\":number or null}],\"policies\":[{\"kind\":\"string\",\"text\":\"string\",\"page\":number or null}]}";
  const msg = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
    max_tokens: 4096,
    messages: [{
      role: "user",
      content: [
        { type: "document", source: { type: "base64", media_type: "application/pdf", data: pdfBuffer.toString("base64") } },
        { type: "text", text: "Extract course, gradingWeights, deadlines, and policies from this syllabus PDF. Return ONLY valid JSON matching: " + schema },
      ],
    }],
  });
  const block = msg.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text returned by Claude");
  const clean = block.text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  const s = clean.indexOf("{");
  const e = clean.lastIndexOf("}");
  if (s === -1 || e === -1 || e <= s) throw new Error("No JSON object in model response");
  return normalizeDraft(JSON.parse(clean.slice(s, e + 1)), filename.replace(/\.pdf$/i, ""));
}

router.post("/", upload.single("file"), async (req: AuthRequest, res: Response) => {
  const file = req.file;
  if (!file) return fail(res, 400, "PDF file is required under field name file");
  if (file.mimetype !== "application/pdf" && !file.originalname.toLowerCase().endsWith(".pdf")) {
    return fail(res, 400, "Only PDF files are supported");
  }
  try {
    const draft = await extractSyllabusFromPdf(file.buffer, file.originalname);
    res.status(201).json({ syllabus: getStore().syllabi.create({ userId: req.user!.id, filename: file.originalname, status: "draft", draft, error: null }) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to extract syllabus";
    res.status(201).json({ syllabus: getStore().syllabi.create({ userId: req.user!.id, filename: file.originalname, status: "failed", draft: null, error: message }) });
  }
});

router.put("/:id/draft", (req: AuthRequest, res: Response) => {
  const existing = getStore().syllabi.findById(req.user!.id, String(req.params.id));
  if (!existing) return fail(res, 404, "Syllabus not found");
  const draft = (req.body as { draft?: unknown })?.draft;
  if (!draft || typeof draft !== "object") return fail(res, 400, "draft object is required");
  res.json({ syllabus: getStore().syllabi.updateDraft(req.user!.id, existing.id, normalizeDraft(draft, existing.filename.replace(/\.pdf$/i, ""))) });
});

router.post("/:id/confirm", (req: AuthRequest, res: Response) => {
  const existing = getStore().syllabi.findById(req.user!.id, String(req.params.id));
  if (!existing) return fail(res, 404, "Syllabus not found");
  if (!existing.draft) return fail(res, 400, "Syllabus has no draft to confirm");
  if (!existing.draft.course.code.trim() || !existing.draft.course.title.trim()) {
    return fail(res, 400, "Draft course code and title are required before confirming");
  }
  const confirmed = getStore().confirmSyllabus(req.user!.id, existing.id);
  if (!confirmed) return fail(res, 400, "Unable to confirm syllabus draft");
  res.status(201).json({ course: confirmed });
});

export default router;
