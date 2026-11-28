// In-browser stand-in for the backend contract in Plan.md, persisted to localStorage.
// ponytail: one shared dataset for every mock user, plaintext passwords; dev/demo only.
// Reset with localStorage.removeItem("mockdb"). Demo login: demo / password.
import type { Course, Deadline, Source, Syllabus, SyllabusDraft } from "@/@types/models";
import { ApiError } from "./api";

interface MockUser {
  id: string;
  username: string;
  email: string;
  password: string;
}
interface DB {
  users: MockUser[];
  courses: Course[];
  syllabi: Syllabus[];
}

const PALETTE = ["#1d2d3d", "#416180", "#749dc4", "#b5d9fd", "#597ea3", "#94bce3", "#2c455d"];
const id = () => crypto.randomUUID();

function seed(): DB {
  const course = (code: string, title: string, color: string): Course => ({
    id: id(), code, title, term: "Fall 2026", color, deadlines: [], gradingWeights: [],
  });
  const A = course("CSCE 3420", "Internet Programming", PALETTE[0]);
  const B = course("CSCE 3600", "Systems Programming", PALETTE[1]);
  const M = course("MATH 3680", "Applied Statistics", PALETTE[2]);
  const E = course("ENGL 2700", "Technical Writing", PALETTE[3]);
  A.gradingWeights = [
    { category: "assignment", weight: 30 },
    { category: "project", weight: 30 },
    { category: "exam", weight: 40 },
  ];
  const rows: [string, Course, string, string, number | null, Source][] = [
    ["2026-10-02", M, "Quiz 3", "quiz", 2, "Canvas"],
    ["2026-10-05", B, "Lab 4", "assignment", 3, "Canvas"],
    ["2026-10-07", A, "Assignment 3", "assignment", 5, "Manual"],
    ["2026-10-09", E, "Memo draft", "assignment", 5, "Syllabus"],
    ["2026-10-12", M, "HW 5", "assignment", 3, "Canvas"],
    ["2026-10-14", B, "Midterm", "exam", 20, "Syllabus"],
    ["2026-10-16", E, "Usability memo", "assignment", 10, "Syllabus"],
    ["2026-10-18", A, "Project proposal", "project", 5, "Syllabus"],
    ["2026-10-19", M, "Quiz 5", "quiz", 2, "Canvas"],
    ["2026-10-20", B, "Lab 6", "assignment", 3, "Canvas"],
    ["2026-10-20", E, "Peer review", "assignment", 5, "Syllabus"],
    ["2026-10-21", A, "Midterm exam", "exam", 20, "Syllabus"],
    ["2026-10-22", M, "HW 7", "assignment", 3, "Canvas"],
    ["2026-10-23", B, "Project 2 milestone", "project", 10, "Syllabus"],
    ["2026-10-23", A, "Reading quiz", "quiz", null, "Canvas"],
    ["2026-10-26", E, "Report outline", "assignment", 5, "Syllabus"],
    ["2026-10-28", A, "Assignment 4", "assignment", 5, "Manual"],
    ["2026-10-28", M, "Midterm", "exam", 25, "Syllabus"],
    ["2026-10-30", B, "Lab 7", "assignment", 3, "Canvas"],
    ["2026-11-02", M, "HW 8", "assignment", 3, "Canvas"],
    ["2026-11-04", B, "Lab 8", "assignment", 3, "Canvas"],
    ["2026-11-06", E, "Report draft", "assignment", 10, "Syllabus"],
    ["2026-11-09", M, "Quiz 6", "quiz", 2, "Canvas"],
    ["2026-11-11", B, "Lab 9", "assignment", 3, "Canvas"],
    ["2026-11-12", E, "Peer review 2", "assignment", 5, "Syllabus"],
    ["2026-11-13", A, "Project checkpoint 2", "project", 10, "Syllabus"],
    ["2026-11-13", M, "HW 9", "assignment", 3, "Canvas"],
    ["2026-11-16", B, "Project 3 milestone", "project", 10, "Syllabus"],
    ["2026-11-18", A, "Assignment 5", "assignment", 5, "Manual"],
    ["2026-11-20", M, "Quiz 7", "quiz", 2, "Canvas"],
    ["2026-11-30", E, "Final paper", "project", 25, "Syllabus"],
    ["2026-12-02", B, "Lab 10", "assignment", 3, "Canvas"],
    ["2026-12-04", A, "Final project", "project", 15, "Syllabus"],
    ["2026-12-08", M, "Final exam", "exam", 30, "Syllabus"],
    ["2026-12-10", B, "Final exam", "exam", 25, "Syllabus"],
  ];
  for (const [dueDate, c, title, category, weight, source] of rows)
    c.deadlines.push({
      id: id(), courseId: c.id, title, category, dueDate, dueTime: null, weight, source,
      completed: dueDate < "2026-11-20",
    });
  return {
    users: [{ id: "demo", username: "demo", email: "demo@school.edu", password: "password" }],
    courses: [A, B, M, E],
    syllabi: [],
  };
}

const sampleDraft = (): SyllabusDraft => ({
  course: { code: "HIST 2610", title: "United States History to 1865", term: "Spring 2027" },
  gradingWeights: [
    { category: "exam", weight: 50 },
    { category: "assignment", weight: 30 },
    { category: "quiz", weight: 20 },
  ],
  deadlines: [
    { title: "Reading response 1", category: "assignment", dueDate: "2027-01-29", dueTime: "23:59", weight: 5, page: 3 },
    { title: "Map quiz", category: "quiz", dueDate: "2027-02-05", dueTime: null, weight: 5, page: 3 },
    { title: "Midterm exam", category: "exam", dueDate: "2027-03-04", dueTime: "09:30", weight: 25, page: 4 },
    { title: "Primary source essay", category: "assignment", dueDate: "2027-04-02", dueTime: "23:59", weight: 15, page: 4 },
    { title: "Final exam", category: "exam", dueDate: "2027-05-06", dueTime: "08:00", weight: 25, page: 5 },
  ],
  policies: [{ kind: "late", text: "Late work loses 10% per day.", page: 2 }],
});

const KEY = "mockdb";
const read = (): DB => JSON.parse(localStorage.getItem(KEY) ?? "null") ?? seed();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function find<T>(item: T | undefined, what: string): T {
  if (!item) throw new ApiError(404, `${what} not found`);
  return item;
}

export async function mockApi(path: string, init: RequestInit = {}): Promise<unknown> {
  await sleep(120);
  const db = read();
  const method = init.method ?? "GET";
  const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
  const [, resource, rid, sub] = path.split("?")[0].split("/");
  const route = `${method} /${resource}${rid ? "/:id" : ""}${sub ? `/${sub}` : ""}`;

  const course = () => find(db.courses.find((c) => c.id === rid), "Course");
  const deadline = () =>
    find(db.courses.flatMap((c) => c.deadlines).find((d) => d.id === rid), "Deadline");
  const syllabus = () => find(db.syllabi.find((s) => s.id === rid), "Syllabus");
  const auth = (u: MockUser) => ({
    token: u.id,
    user: { id: u.id, username: u.username, email: u.email },
  });

  let result: unknown;
  switch (route) {
    case "POST /login": {
      const u = db.users.find((u) => u.username === body.username && u.password === body.password);
      if (!u) throw new ApiError(401, "Invalid username or password");
      result = auth(u);
      break;
    }
    case "POST /signup": {
      if (db.users.some((u) => u.username === body.username || u.email === body.email))
        throw new ApiError(409, "Username or email is already taken");
      const u = { id: id(), ...body };
      db.users.push(u);
      result = auth(u);
      break;
    }
    case "GET /courses":
      result = { courses: db.courses };
      break;
    case "POST /courses": {
      if (db.courses.some((c) => c.code === body.code))
        throw new ApiError(409, `${body.code} already exists`);
      const c: Course = {
        id: id(), ...body, color: PALETTE[db.courses.length % PALETTE.length],
        deadlines: [], gradingWeights: [],
      };
      db.courses.push(c);
      result = { course: c };
      break;
    }
    case "GET /courses/:id":
      result = { course: course() };
      break;
    case "PUT /courses/:id":
      result = { course: Object.assign(course(), body) };
      break;
    case "DELETE /courses/:id":
      db.courses = db.courses.filter((c) => c.id !== course().id);
      result = { deleted: true };
      break;
    case "POST /courses/:id/deadlines": {
      const d: Deadline = { id: id(), courseId: rid, source: "Manual", completed: false, ...body };
      course().deadlines.push(d);
      result = { deadline: d };
      break;
    }
    case "PATCH /deadlines/:id":
      result = { deadline: Object.assign(deadline(), body) };
      break;
    case "DELETE /deadlines/:id": {
      const d = deadline();
      const c = find(db.courses.find((c) => c.id === d.courseId), "Course");
      c.deadlines = c.deadlines.filter((x) => x.id !== d.id);
      result = { deleted: true };
      break;
    }
    case "POST /syllabi": {
      await sleep(1500); // pretend Claude is reading the PDF
      const file = (body as FormData).get("file") as File;
      const s: Syllabus = { id: id(), filename: file.name, status: "draft", draft: sampleDraft() };
      db.syllabi.push(s);
      result = { syllabus: s };
      break;
    }
    case "GET /syllabi/:id":
      result = { syllabus: syllabus() };
      break;
    case "PUT /syllabi/:id/draft":
      result = { syllabus: Object.assign(syllabus(), { draft: body.draft }) };
      break;
    case "POST /syllabi/:id/confirm": {
      const s = syllabus();
      const draft = find(s.draft ?? undefined, "Draft");
      let c = db.courses.find((c) => c.code === draft.course.code);
      if (!c) {
        c = { id: id(), ...draft.course, color: PALETTE[db.courses.length % PALETTE.length], deadlines: [] };
        db.courses.push(c);
      }
      Object.assign(c, draft.course, { gradingWeights: draft.gradingWeights });
      for (const { page: _page, ...d } of draft.deadlines)
        c.deadlines.push({ id: id(), courseId: c.id, source: "Syllabus", completed: false, ...d });
      s.status = "confirmed";
      result = { course: c };
      break;
    }
    default:
      throw new ApiError(404, `Mock has no route for ${method} ${path}`);
  }
  localStorage.setItem(KEY, JSON.stringify(db));
  return structuredClone(result);
}
