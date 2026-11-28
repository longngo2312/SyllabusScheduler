// Shapes from the API contract in Plan.md.

export type Source = "Syllabus" | "Manual" | "Canvas";

export interface Deadline {
  id: string;
  courseId: string;
  title: string;
  category: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string | null; // HH:MM
  weight?: number | null; // % of the final grade
  source: Source;
  completed: boolean;
}

export type DeadlineInput = Pick<
  Deadline,
  "title" | "category" | "dueDate" | "dueTime" | "weight"
>;

export interface GradingWeight {
  category: string;
  weight: number;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  term?: string | null;
  color: string;
  gradingWeights?: GradingWeight[];
  deadlines: Deadline[];
}

export type CourseInput = Pick<Course, "code" | "title" | "term">;

export interface CalendarEvent {
  id: string;
  date: string;
  time?: string | null;
  title: string;
  category: string;
  weight?: number | null;
  source: Source;
  completed: boolean;
  course: Pick<Course, "id" | "code" | "color">;
}

export interface SyllabusDraft {
  course: { code: string; title: string; term: string };
  gradingWeights: GradingWeight[];
  deadlines: (DeadlineInput & { page?: number | null })[];
  policies: { kind: string; text: string; page?: number | null }[];
}

export interface Syllabus {
  id: string;
  filename: string;
  status: "draft" | "confirmed" | "failed";
  draft: SyllabusDraft | null;
  error?: string | null;
}

export const CATEGORIES = [
  "exam",
  "project",
  "quiz",
  "assignment",
  "reading",
  "other",
] as const;
