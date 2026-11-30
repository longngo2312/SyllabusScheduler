// Syllabus PDF -> SyllabusDraft with a local Ollama model.
// The PDF's text is sent to the model; Ollama constrains its reply to DRAFT_SCHEMA.

import { extractText, getDocumentProxy } from "unpdf";
import { CATEGORIES } from "./types.js";

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen3.5:4b";

const nullable = (type: string) => ({ type: [type, "null"] });

/**
 * Plain JSON Schema for a SyllabusDraft (see types.ts). Ollama's `format` enforces it while
 * decoding; hosted schema-based extractors (e.g. LandingAI ADE) accept the same schema.
 */
export const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    course: {
      type: "object",
      properties: {
        code: { type: "string", description: 'Course number as written, e.g. "CS 2211A"' },
        title: { type: "string", description: "Course name" },
        term: { type: "string", description: 'e.g. "Fall 2025"' },
      },
      required: ["code", "title", "term"],
    },
    gradingWeights: {
      type: "array",
      description: "Each graded component and its percent of the final grade",
      items: {
        type: "object",
        properties: {
          category: { type: "string", description: 'Component name as written, e.g. "Homework"' },
          weight: { type: "number", description: "Percent of the final grade, e.g. 15 for 15%" },
        },
        required: ["category", "weight"],
      },
    },
    deadlines: {
      type: "array",
      description: "Graded items with a specific calendar date",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          category: { type: "string", enum: [...CATEGORIES] },
          dueDate: { type: "string", description: "YYYY-MM-DD" },
          dueTime: { ...nullable("string"), description: "24-hour HH:MM, or null" },
          weight: { ...nullable("number"), description: "This item's percent of the final grade, or null" },
          page: { ...nullable("integer"), description: "Page the item appears on" },
        },
        required: ["title", "category", "dueDate", "dueTime", "weight", "page"],
      },
    },
    policies: {
      type: "array",
      items: {
        type: "object",
        properties: {
          kind: { type: "string", enum: ["late", "attendance", "makeup", "integrity", "other"] },
          text: { type: "string", description: "One-sentence summary" },
          page: nullable("integer"),
        },
        required: ["kind", "text", "page"],
      },
    },
  },
  required: ["course", "gradingWeights", "deadlines", "policies"],
} as const;

const PROMPT = `You extract data from a course syllabus into JSON for a student's calendar.

- course: the course code as written (e.g. "CS 2211A"), its title, and the term (e.g. "Fall 2025").
- gradingWeights: every graded component in the grading section with its percent of the final grade (15 for 15%).
  category is the component's name as the syllabus writes it (e.g. "Homework Assignments", "Midterm Exam 1").
- deadlines: every graded item that has a specific calendar date: exams, midterms, finals, quizzes, assignments, homework, labs, projects, papers.
  - When one date lists several items (e.g. "Quiz 3, Project 0  Sep 7"), output one deadline per item.
  - dueDate is YYYY-MM-DD: the date the item is due or taken, not the date it is released or opens ("out").
    When the syllabus omits the year, infer it from the term.
  - dueTime is 24-hour HH:MM when a time is given (for exams, the start time), else null.
  - weight is that single item's percent of the final grade when stated or clearly derivable, else null.
  - category is one of: ${CATEGORIES.join(", ")}. Labs and homework are "assignment"; midterms and finals are "exam".
  - Skip items with no specific date (TBA, "during the final exam period"), lectures, class meetings, readings and holidays.
  - page is the page number from the "--- Page N ---" marker above the item.
- policies: one-sentence summaries of the late work, attendance, makeup and academic integrity policies, if present.

Use only information in the syllabus. Do not invent dates.`;

/** Text of every page, each preceded by a "--- Page N ---" marker. Empty for scanned PDFs. */
export async function pdfToText(pdf: Uint8Array): Promise<string> {
  const { text } = await extractText(await getDocumentProxy(pdf), { mergePages: false });
  return text.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join("\n\n");
}

/** Raw model output shaped by DRAFT_SCHEMA; run it through normalizeDraft before storing. */
export async function extractDraft(text: string, model = OLLAMA_MODEL): Promise<unknown> {
  if (!text.replace(/--- Page \d+ ---/g, "").trim()) {
    throw new Error("No text found in this PDF (it may be a scan).");
  }
  let res: Response;
  try {
    res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        format: DRAFT_SCHEMA,
        think: false, // with thinking on, qwen3.5:4b used the whole num_predict budget reasoning and never answered
        // ponytail: fixed 16k context fits ~40 pages of syllabus; raise num_ctx for longer ones.
        // num_predict caps runaway generation (seen with qwen2.5:7b looping for 30+ min).
        options: { temperature: 0, num_ctx: 16384, num_predict: 4096 },
        messages: [
          { role: "system", content: PROMPT },
          { role: "user", content: text },
        ],
      }),
    });
  } catch {
    throw new Error(`Can't reach Ollama at ${OLLAMA_URL}. Is it running?`);
  }
  if (!res.ok || !res.body) throw new Error(`Ollama error ${res.status}: ${await res.text()}`);

  // Streamed (NDJSON, one line per token batch) so a slow model isn't cut off by
  // fetch's 5-minute wait for response headers.
  let out = "";
  let pending = "";
  for await (const chunk of res.body.pipeThrough(new TextDecoderStream())) {
    const lines = (pending + chunk).split("\n");
    pending = lines.pop()!;
    for (const line of lines.filter((l) => l.trim())) {
      const msg = JSON.parse(line) as { message?: { content: string }; error?: string };
      if (msg.error) throw new Error(`Ollama error: ${msg.error}`);
      out += msg.message?.content ?? "";
    }
  }
  try {
    return JSON.parse(out);
  } catch {
    throw new Error("The model's answer was cut off. Try a shorter syllabus or a larger model.");
  }
}
