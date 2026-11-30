// Seeds a demo account (demo / password123) with the Fall 2026 sample semester.
// Run: npm run seed. Skips if the demo user exists; delete data/syllabus.db to reseed.

import bcrypt from "bcryptjs";
import type { DeadlineInput, GradingWeight, Source } from "../types.js";
import { createSqliteStore } from "./sqliteDb.js";

const TERM = "Fall 2026";
const DONE_BEFORE = "2026-11-20"; // deadlines before this are marked completed

const COURSES: Record<string, { title: string; weights: GradingWeight[] }> = {
  "CSCE 3420": {
    title: "Internet Programming",
    weights: [
      { category: "assignment", weight: 30 },
      { category: "project", weight: 30 },
      { category: "exam", weight: 40 },
    ],
  },
  "CSCE 3600": { title: "Systems Programming", weights: [] },
  "MATH 3680": { title: "Applied Statistics", weights: [] },
  "ENGL 2700": { title: "Technical Writing", weights: [] },
};

type Row = [dueDate: string, code: string, title: string, category: string, weight: number | null, source: Source];
const ROWS: Row[] = [
  ["2026-10-02", "MATH 3680", "Quiz 3", "quiz", 2, "Canvas"],
  ["2026-10-05", "CSCE 3600", "Lab 4", "assignment", 3, "Canvas"],
  ["2026-10-07", "CSCE 3420", "Assignment 3", "assignment", 5, "Manual"],
  ["2026-10-09", "ENGL 2700", "Memo draft", "assignment", 5, "Syllabus"],
  ["2026-10-12", "MATH 3680", "HW 5", "assignment", 3, "Canvas"],
  ["2026-10-14", "CSCE 3600", "Midterm", "exam", 20, "Syllabus"],
  ["2026-10-16", "ENGL 2700", "Usability memo", "assignment", 10, "Syllabus"],
  ["2026-10-18", "CSCE 3420", "Project proposal", "project", 5, "Syllabus"],
  ["2026-10-19", "MATH 3680", "Quiz 5", "quiz", 2, "Canvas"],
  ["2026-10-20", "CSCE 3600", "Lab 6", "assignment", 3, "Canvas"],
  ["2026-10-20", "ENGL 2700", "Peer review", "assignment", 5, "Syllabus"],
  ["2026-10-21", "CSCE 3420", "Midterm exam", "exam", 20, "Syllabus"],
  ["2026-10-22", "MATH 3680", "HW 7", "assignment", 3, "Canvas"],
  ["2026-10-23", "CSCE 3600", "Project 2 milestone", "project", 10, "Syllabus"],
  ["2026-10-23", "CSCE 3420", "Reading quiz", "quiz", null, "Canvas"],
  ["2026-10-26", "ENGL 2700", "Report outline", "assignment", 5, "Syllabus"],
  ["2026-10-28", "CSCE 3420", "Assignment 4", "assignment", 5, "Manual"],
  ["2026-10-28", "MATH 3680", "Midterm", "exam", 25, "Syllabus"],
  ["2026-10-30", "CSCE 3600", "Lab 7", "assignment", 3, "Canvas"],
  ["2026-11-02", "MATH 3680", "HW 8", "assignment", 3, "Canvas"],
  ["2026-11-04", "CSCE 3600", "Lab 8", "assignment", 3, "Canvas"],
  ["2026-11-06", "ENGL 2700", "Report draft", "assignment", 10, "Syllabus"],
  ["2026-11-09", "MATH 3680", "Quiz 6", "quiz", 2, "Canvas"],
  ["2026-11-11", "CSCE 3600", "Lab 9", "assignment", 3, "Canvas"],
  ["2026-11-12", "ENGL 2700", "Peer review 2", "assignment", 5, "Syllabus"],
  ["2026-11-13", "CSCE 3420", "Project checkpoint 2", "project", 10, "Syllabus"],
  ["2026-11-13", "MATH 3680", "HW 9", "assignment", 3, "Canvas"],
  ["2026-11-16", "CSCE 3600", "Project 3 milestone", "project", 10, "Syllabus"],
  ["2026-11-18", "CSCE 3420", "Assignment 5", "assignment", 5, "Manual"],
  ["2026-11-20", "MATH 3680", "Quiz 7", "quiz", 2, "Canvas"],
  ["2026-11-30", "ENGL 2700", "Final paper", "project", 25, "Syllabus"],
  ["2026-12-02", "CSCE 3600", "Lab 10", "assignment", 3, "Canvas"],
  ["2026-12-04", "CSCE 3420", "Final project", "project", 15, "Syllabus"],
  ["2026-12-08", "MATH 3680", "Final exam", "exam", 30, "Syllabus"],
  ["2026-12-10", "CSCE 3600", "Final exam", "exam", 25, "Syllabus"],
];

const input = ([dueDate, , title, category, weight]: Row): DeadlineInput => ({
  title, category, dueDate, dueTime: null, weight,
});

const store = await createSqliteStore();
if (store.users.findByUsername("demo")) {
  console.log('[seed] "demo" already exists; delete data/syllabus.db to reseed.');
  process.exit(0);
}

const user = store.users.create({
  username: "demo",
  email: "demo@example.com",
  passwordHash: await bcrypt.hash("password123", 10),
});

for (const [code, { title, weights }] of Object.entries(COURSES)) {
  const rows = ROWS.filter((r) => r[1] === code);
  // Syllabus rows go through the real upload → confirm path, which also stores grading weights.
  const syllabus = store.syllabi.create({
    userId: user.id,
    filename: `${code}.pdf`,
    status: "draft",
    draft: {
      course: { code, title, term: TERM },
      gradingWeights: weights,
      deadlines: rows.filter((r) => r[5] === "Syllabus").map(input),
      policies: [],
    },
  });
  const course = store.confirmSyllabus(user.id, syllabus.id)!;

  for (const r of rows.filter((r) => r[5] !== "Syllabus")) {
    const d = store.deadlines.create(user.id, course.id, input(r))!;
    store.deadlines.update(user.id, d.id, { source: r[5] });
  }
  for (const d of store.courses.findById(user.id, course.id)!.deadlines)
    if (d.dueDate < DONE_BEFORE) store.deadlines.update(user.id, d.id, { completed: true });
}

console.log(`[seed] demo / password123: ${Object.keys(COURSES).length} courses, ${ROWS.length} deadlines.`);
