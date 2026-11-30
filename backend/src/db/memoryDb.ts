// Temporary in-memory DB stub until SQLite DB queries are ready
// Benjamin Martinez

import crypto from "node:crypto";
import {
  PALETTE,
  type CalendarEvent,
  type Course,
  type CourseInput,
  type Deadline,
  type DeadlineInput,
  type Syllabus,
  type SyllabusDraft,
  type UserRecord,
} from "../types.js";

interface StoredCourse extends Course {
  userId: string;
}

interface StoredSyllabus extends Syllabus {
  userId: string;
  courseId: string | null;
}

const userRows: UserRecord[] = [];
const courseRows: StoredCourse[] = [];
const syllabusRows: StoredSyllabus[] = [];

function toPublicCourse(c: StoredCourse): Course {
  const { userId: _userId, ...rest } = c;
  return {
    ...rest,
    gradingWeights: [...(rest.gradingWeights ?? [])],
    deadlines: [...rest.deadlines],
  };
}

function toPublicSyllabus(s: StoredSyllabus): Syllabus {
  const { userId: _userId, courseId: _courseId, ...rest } = s;
  return { ...rest };
}

export const users = {
  findById(id: string): UserRecord | undefined {
    return userRows.find((u) => u.id === id);
  },
  findByUsername(username: string): UserRecord | undefined {
    const target = username.trim().toLowerCase();
    return userRows.find((u) => u.username.toLowerCase() === target);
  },
  findByEmail(email: string): UserRecord | undefined {
    const target = email.trim().toLowerCase();
    return userRows.find((u) => u.email.toLowerCase() === target);
  },
  create(input: { username: string; email: string; passwordHash: string }): UserRecord {
    const user: UserRecord = {
      id: crypto.randomUUID(),
      username: input.username.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
    };
    userRows.push(user);
    return user;
  },
};

export const courses = {
  list(userId: string, filters?: { q?: string; term?: string }): Course[] {
    const q = filters?.q?.trim().toLowerCase() ?? "";
    const term = filters?.term?.trim().toLowerCase() ?? "";

    return courseRows
      .filter((c) => {
        if (c.userId !== userId) return false;
        if (term && (c.term ?? "").toLowerCase() !== term) return false;
        if (q) {
          const matchCode = c.code.toLowerCase().includes(q);
          const matchTitle = c.title.toLowerCase().includes(q);
          if (!matchCode && !matchTitle) return false;
        }
        return true;
      })
      .map(toPublicCourse);
  },
  findById(userId: string, courseId: string): Course | undefined {
    const found = courseRows.find((c) => c.id === courseId && c.userId === userId);
    return found ? toPublicCourse(found) : undefined;
  },
  findByCode(userId: string, code: string): Course | undefined {
    const target = code.trim().toLowerCase();
    const found = courseRows.find(
      (c) => c.userId === userId && c.code.toLowerCase() === target,
    );
    return found ? toPublicCourse(found) : undefined;
  },
  create(userId: string, input: CourseInput): Course {
    const userCourseCount = courseRows.filter((c) => c.userId === userId).length;
    const created: StoredCourse = {
      id: crypto.randomUUID(),
      userId,
      code: input.code.trim(),
      title: input.title.trim(),
      term: input.term?.trim() || null,
      color: PALETTE[userCourseCount % PALETTE.length],
      gradingWeights: [],
      deadlines: [],
    };
    courseRows.push(created);
    return toPublicCourse(created);
  },
  update(userId: string, courseId: string, patch: Partial<CourseInput>): Course | undefined {
    const found = courseRows.find((c) => c.id === courseId && c.userId === userId);
    if (!found) return undefined;

    if (patch.code !== undefined) found.code = patch.code.trim();
    if (patch.title !== undefined) found.title = patch.title.trim();
    if (patch.term !== undefined) found.term = patch.term ? patch.term.trim() : null;

    return toPublicCourse(found);
  },
  remove(userId: string, courseId: string): boolean {
    const idx = courseRows.findIndex((c) => c.id === courseId && c.userId === userId);
    if (idx === -1) return false;
    courseRows.splice(idx, 1);
    return true;
  },
};

export const deadlines = {
  create(userId: string, courseId: string, input: DeadlineInput): Deadline | undefined {
    const course = courseRows.find((c) => c.id === courseId && c.userId === userId);
    if (!course) return undefined;

    const created: Deadline = {
      id: crypto.randomUUID(),
      courseId,
      title: input.title.trim(),
      category: input.category.trim(),
      dueDate: input.dueDate,
      dueTime: input.dueTime ?? null,
      weight: input.weight ?? null,
      source: "Manual",
      completed: false,
    };
    course.deadlines.push(created);
    return { ...created };
  },
  update(
    userId: string,
    deadlineId: string,
    patch: Partial<Omit<Deadline, "id" | "courseId">>,
  ): Deadline | undefined {
    for (const course of courseRows) {
      if (course.userId !== userId) continue;
      const found = course.deadlines.find((d) => d.id === deadlineId);
      if (!found) continue;

      if (patch.title !== undefined) found.title = patch.title.trim();
      if (patch.category !== undefined) found.category = patch.category.trim();
      if (patch.dueDate !== undefined) found.dueDate = patch.dueDate;
      if (patch.dueTime !== undefined) found.dueTime = patch.dueTime;
      if (patch.weight !== undefined) found.weight = patch.weight;
      if (patch.source !== undefined) found.source = patch.source;
      if (patch.completed !== undefined) found.completed = Boolean(patch.completed);

      return { ...found };
    }
    return undefined;
  },
  remove(userId: string, deadlineId: string): boolean {
    for (const course of courseRows) {
      if (course.userId !== userId) continue;
      const idx = course.deadlines.findIndex((d) => d.id === deadlineId);
      if (idx !== -1) {
        course.deadlines.splice(idx, 1);
        return true;
      }
    }
    return false;
  },
};

export const syllabi = {
  create(input: {
    id?: string;
    userId: string;
    filename: string;
    status: "draft" | "confirmed" | "failed";
    draft: SyllabusDraft | null;
    error?: string | null;
  }): Syllabus {
    const created: StoredSyllabus = {
      id: input.id ?? crypto.randomUUID(),
      userId: input.userId,
      courseId: null,
      filename: input.filename,
      status: input.status,
      draft: input.draft,
      error: input.error ?? null,
    };
    syllabusRows.push(created);
    return toPublicSyllabus(created);
  },
  findById(userId: string, syllabusId: string): Syllabus | undefined {
    const found = syllabusRows.find((s) => s.id === syllabusId && s.userId === userId);
    return found ? toPublicSyllabus(found) : undefined;
  },
  updateDraft(userId: string, syllabusId: string, draft: SyllabusDraft): Syllabus | undefined {
    const found = syllabusRows.find((s) => s.id === syllabusId && s.userId === userId);
    if (!found) return undefined;
    found.draft = draft;
    found.status = "draft";
    found.error = null;
    return toPublicSyllabus(found);
  },
};

export function eventsInRange(userId: string, from?: string, to?: string): CalendarEvent[] {
  const results: CalendarEvent[] = [];

  for (const course of courseRows) {
    if (course.userId !== userId) continue;
    for (const d of course.deadlines) {
      if (from && d.dueDate < from) continue;
      if (to && d.dueDate > to) continue;
      results.push({
        id: d.id,
        date: d.dueDate,
        time: d.dueTime ?? null,
        title: d.title,
        category: d.category,
        weight: d.weight ?? null,
        source: d.source,
        completed: d.completed,
        course: {
          id: course.id,
          code: course.code,
          color: course.color,
        },
      });
    }
  }

  return results.sort((a, b) => a.date.localeCompare(b.date));
}

export function confirmSyllabus(userId: string, syllabusId: string): Course | undefined {
  const syllabus = syllabusRows.find((s) => s.id === syllabusId && s.userId === userId);
  if (!syllabus || !syllabus.draft) return undefined;

  const { course: draftCourse, gradingWeights, deadlines: draftDeadlines } = syllabus.draft;
  const targetCode = draftCourse.code.trim().toLowerCase();

  let course = courseRows.find(
    (c) => c.userId === userId && c.code.toLowerCase() === targetCode,
  );

  if (!course) {
    const userCourseCount = courseRows.filter((c) => c.userId === userId).length;
    course = {
      id: crypto.randomUUID(),
      userId,
      code: draftCourse.code.trim(),
      title: draftCourse.title.trim(),
      term: draftCourse.term?.trim() || null,
      color: PALETTE[userCourseCount % PALETTE.length],
      gradingWeights: [],
      deadlines: [],
    };
    courseRows.push(course);
  } else {
    course.code = draftCourse.code.trim();
    course.title = draftCourse.title.trim();
    course.term = draftCourse.term?.trim() || null;
  }

  course.gradingWeights = gradingWeights.map((gw) => ({
    category: gw.category.trim(),
    weight: Number(gw.weight),
  }));

  course.deadlines = course.deadlines.filter((d) => d.source !== "Syllabus");
  for (const item of draftDeadlines) {
    course.deadlines.push({
      id: crypto.randomUUID(),
      courseId: course.id,
      title: item.title.trim(),
      category: item.category.trim(),
      dueDate: item.dueDate,
      dueTime: item.dueTime ?? null,
      weight: item.weight ?? null,
      source: "Syllabus",
      completed: false,
    });
  }

  syllabus.status = "confirmed";
  syllabus.courseId = course.id;

  return toPublicCourse(course);
}
