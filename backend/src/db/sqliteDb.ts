import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PALETTE,
  type CalendarEvent,
  type Course,
  type CourseInput,
  type Deadline,
  type DeadlineInput,
  type GradingWeight,
  type Source,
  type Syllabus,
  type SyllabusDraft,
  type UserRecord,
} from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface DbStore {
  mode: "sqlite" | "memory";
  users: {
    findById(id: string): UserRecord | undefined;
    findByUsername(username: string): UserRecord | undefined;
    findByEmail(email: string): UserRecord | undefined;
    create(input: { username: string; email: string; passwordHash: string }): UserRecord;
  };
  courses: {
    list(userId: string, filters?: { q?: string; term?: string }): Course[];
    findById(userId: string, courseId: string): Course | undefined;
    findByCode(userId: string, code: string): Course | undefined;
    create(userId: string, input: CourseInput): Course;
    update(userId: string, courseId: string, patch: Partial<CourseInput>): Course | undefined;
    remove(userId: string, courseId: string): boolean;
  };
  deadlines: {
    create(userId: string, courseId: string, input: DeadlineInput): Deadline | undefined;
    update(
      userId: string,
      deadlineId: string,
      patch: Partial<Omit<Deadline, "id" | "courseId">>,
    ): Deadline | undefined;
    remove(userId: string, deadlineId: string): boolean;
  };
  syllabi: {
    create(input: {
      id?: string;
      userId: string;
      filename: string;
      status: "draft" | "confirmed" | "failed";
      draft: SyllabusDraft | null;
      error?: string | null;
    }): Syllabus;
    findById(userId: string, syllabusId: string): Syllabus | undefined;
    updateDraft(userId: string, syllabusId: string, draft: SyllabusDraft): Syllabus | undefined;
  };
  eventsInRange(userId: string, from?: string, to?: string): CalendarEvent[];
  confirmSyllabus(userId: string, syllabusId: string): Course | undefined;
}

function mapDeadlineRow(row: Record<string, unknown>): Deadline {
  return {
    id: String(row.id),
    courseId: String(row.course_id),
    title: String(row.title),
    category: String(row.category),
    dueDate: String(row.due_date),
    dueTime: row.due_time == null ? null : String(row.due_time),
    weight: row.weight == null ? null : Number(row.weight),
    source: (String(row.source) as Source) || "Manual",
    completed: Boolean(Number(row.completed)),
  };
}

export async function createSqliteStore(dbPath?: string): Promise<DbStore> {
  const sqliteModule = (await import("node:sqlite")) as {
    DatabaseSync: new (filename: string) => {
      exec(sql: string): void;
      prepare(sql: string): {
        get(...params: unknown[]): Record<string, unknown> | undefined;
        all(...params: unknown[]): Record<string, unknown>[];
        run(...params: unknown[]): { changes: number };
      };
    };
  };

  const resolvedPath =
    dbPath ||
    process.env.SQLITE_PATH ||
    path.resolve(__dirname, "../../data/syllabus.db");

  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  const db = new sqliteModule.DatabaseSync(resolvedPath);
  db.exec("PRAGMA foreign_keys = ON;");

  const schemaPath = path.resolve(__dirname, "./schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf8");
  db.exec(schemaSql);

  const loadCourseDetails = (courseRow: Record<string, unknown>): Course => {
    const courseId = String(courseRow.id);
    const weightRows = db
      .prepare("SELECT category, weight FROM grading_weights WHERE course_id = ?")
      .all(courseId);
    const deadlineRows = db
      .prepare("SELECT * FROM deadlines WHERE course_id = ? ORDER BY due_date ASC")
      .all(courseId);

    const gradingWeights: GradingWeight[] = weightRows.map((w) => ({
      category: String(w.category),
      weight: Number(w.weight),
    }));

    return {
      id: courseId,
      code: String(courseRow.code),
      title: String(courseRow.title),
      term: courseRow.term == null ? null : String(courseRow.term),
      color: String(courseRow.color),
      gradingWeights,
      deadlines: deadlineRows.map(mapDeadlineRow),
    };
  };

  return {
    mode: "sqlite",
    users: {
      findById(id: string): UserRecord | undefined {
        const row = db
          .prepare("SELECT id, username, email, password_hash FROM users WHERE id = ?")
          .get(id);
        if (!row) return undefined;
        return {
          id: String(row.id),
          username: String(row.username),
          email: String(row.email),
          passwordHash: row.password_hash == null ? null : String(row.password_hash),
        };
      },
      findByUsername(username: string): UserRecord | undefined {
        const target = username.trim().toLowerCase();
        const row = db
          .prepare(
            "SELECT id, username, email, password_hash FROM users WHERE lower(username) = ?",
          )
          .get(target);
        if (!row) return undefined;
        return {
          id: String(row.id),
          username: String(row.username),
          email: String(row.email),
          passwordHash: row.password_hash == null ? null : String(row.password_hash),
        };
      },
      findByEmail(email: string): UserRecord | undefined {
        const target = email.trim().toLowerCase();
        const row = db
          .prepare("SELECT id, username, email, password_hash FROM users WHERE lower(email) = ?")
          .get(target);
        if (!row) return undefined;
        return {
          id: String(row.id),
          username: String(row.username),
          email: String(row.email),
          passwordHash: row.password_hash == null ? null : String(row.password_hash),
        };
      },
      create(input: { username: string; email: string; passwordHash: string }): UserRecord {
        const id = crypto.randomUUID();
        const username = input.username.trim();
        const email = input.email.trim().toLowerCase();
        db.prepare(
          "INSERT INTO users (id, username, email, password_hash) VALUES (?, ?, ?, ?)",
        ).run(id, username, email, input.passwordHash);
        return { id, username, email, passwordHash: input.passwordHash };
      },
    },
    courses: {
      list(userId: string, filters?: { q?: string; term?: string }): Course[] {
        const rows = db.prepare("SELECT * FROM courses WHERE user_id = ?").all(userId);
        const q = filters?.q?.trim().toLowerCase() ?? "";
        const term = filters?.term?.trim().toLowerCase() ?? "";

        return rows
          .filter((r) => {
            if (term && String(r.term ?? "").toLowerCase() !== term) return false;
            if (q) {
              const matchCode = String(r.code).toLowerCase().includes(q);
              const matchTitle = String(r.title).toLowerCase().includes(q);
              if (!matchCode && !matchTitle) return false;
            }
            return true;
          })
          .map(loadCourseDetails);
      },
      findById(userId: string, courseId: string): Course | undefined {
        const row = db
          .prepare("SELECT * FROM courses WHERE id = ? AND user_id = ?")
          .get(courseId, userId);
        return row ? loadCourseDetails(row) : undefined;
      },
      findByCode(userId: string, code: string): Course | undefined {
        const row = db
          .prepare("SELECT * FROM courses WHERE user_id = ? AND lower(code) = ?")
          .get(userId, code.trim().toLowerCase());
        return row ? loadCourseDetails(row) : undefined;
      },
      create(userId: string, input: CourseInput): Course {
        const countRow = db
          .prepare("SELECT COUNT(*) AS cnt FROM courses WHERE user_id = ?")
          .get(userId);
        const idx = Number(countRow?.cnt ?? 0);
        const id = crypto.randomUUID();
        const code = input.code.trim();
        const title = input.title.trim();
        const term = input.term?.trim() || null;
        const color = PALETTE[idx % PALETTE.length];

        db.prepare(
          "INSERT INTO courses (id, user_id, code, title, term, color) VALUES (?, ?, ?, ?, ?, ?)",
        ).run(id, userId, code, title, term, color);

        return { id, code, title, term, color, gradingWeights: [], deadlines: [] };
      },
      update(
        userId: string,
        courseId: string,
        patch: Partial<CourseInput>,
      ): Course | undefined {
        const existing = db
          .prepare("SELECT * FROM courses WHERE id = ? AND user_id = ?")
          .get(courseId, userId);
        if (!existing) return undefined;

        const code = patch.code !== undefined ? patch.code.trim() : String(existing.code);
        const title = patch.title !== undefined ? patch.title.trim() : String(existing.title);
        const term =
          patch.term !== undefined
            ? patch.term
              ? patch.term.trim()
              : null
            : existing.term == null
              ? null
              : String(existing.term);

        db.prepare(
          "UPDATE courses SET code = ?, title = ?, term = ? WHERE id = ? AND user_id = ?",
        ).run(code, title, term, courseId, userId);

        const updated = db
          .prepare("SELECT * FROM courses WHERE id = ? AND user_id = ?")
          .get(courseId, userId);
        return updated ? loadCourseDetails(updated) : undefined;
      },
      remove(userId: string, courseId: string): boolean {
        const res = db
          .prepare("DELETE FROM courses WHERE id = ? AND user_id = ?")
          .run(courseId, userId);
        return res.changes > 0;
      },
    },
    deadlines: {
      create(userId: string, courseId: string, input: DeadlineInput): Deadline | undefined {
        const course = db
          .prepare("SELECT id FROM courses WHERE id = ? AND user_id = ?")
          .get(courseId, userId);
        if (!course) return undefined;

        const id = crypto.randomUUID();
        const title = input.title.trim();
        const category = input.category.trim();
        const dueDate = input.dueDate;
        const dueTime = input.dueTime ?? null;
        const weight = input.weight ?? null;

        db.prepare(
          `INSERT INTO deadlines (id, course_id, title, category, due_date, due_time, weight, source, completed)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Manual', 0)`,
        ).run(id, courseId, title, category, dueDate, dueTime, weight);

        return {
          id,
          courseId,
          title,
          category,
          dueDate,
          dueTime,
          weight,
          source: "Manual",
          completed: false,
        };
      },
      update(
        userId: string,
        deadlineId: string,
        patch: Partial<Omit<Deadline, "id" | "courseId">>,
      ): Deadline | undefined {
        const existing = db
          .prepare(
            `SELECT d.* FROM deadlines d
             JOIN courses c ON c.id = d.course_id
             WHERE d.id = ? AND c.user_id = ?`,
          )
          .get(deadlineId, userId);
        if (!existing) return undefined;

        const title = patch.title !== undefined ? patch.title.trim() : String(existing.title);
        const category =
          patch.category !== undefined ? patch.category.trim() : String(existing.category);
        const dueDate = patch.dueDate !== undefined ? patch.dueDate : String(existing.due_date);
        const dueTime =
          patch.dueTime !== undefined
            ? patch.dueTime
            : existing.due_time == null
              ? null
              : String(existing.due_time);
        const weight =
          patch.weight !== undefined
            ? patch.weight
            : existing.weight == null
              ? null
              : Number(existing.weight);
        const source = patch.source !== undefined ? patch.source : String(existing.source);
        const completed =
          patch.completed !== undefined ? (patch.completed ? 1 : 0) : Number(existing.completed);

        db.prepare(
          `UPDATE deadlines
           SET title = ?, category = ?, due_date = ?, due_time = ?, weight = ?, source = ?, completed = ?
           WHERE id = ?`,
        ).run(title, category, dueDate, dueTime, weight, source, completed, deadlineId);

        const row = db.prepare("SELECT * FROM deadlines WHERE id = ?").get(deadlineId);
        return row ? mapDeadlineRow(row) : undefined;
      },
      remove(userId: string, deadlineId: string): boolean {
        const res = db
          .prepare(
            `DELETE FROM deadlines
             WHERE id = ? AND course_id IN (SELECT id FROM courses WHERE user_id = ?)`,
          )
          .run(deadlineId, userId);
        return res.changes > 0;
      },
    },
    syllabi: {
      create(input): Syllabus {
        const id = input.id ?? crypto.randomUUID();
        const draftJson = input.draft ? JSON.stringify(input.draft) : null;
        db.prepare(
          `INSERT INTO syllabi (id, user_id, course_id, filename, status, draft_json, error)
           VALUES (?, ?, NULL, ?, ?, ?, ?)`,
        ).run(id, input.userId, input.filename, input.status, draftJson, input.error ?? null);

        return {
          id,
          filename: input.filename,
          status: input.status,
          draft: input.draft,
          error: input.error ?? null,
        };
      },
      findById(userId: string, syllabusId: string): Syllabus | undefined {
        const row = db
          .prepare("SELECT * FROM syllabi WHERE id = ? AND user_id = ?")
          .get(syllabusId, userId);
        if (!row) return undefined;
        return {
          id: String(row.id),
          filename: String(row.filename),
          status: String(row.status) as Syllabus["status"],
          draft: row.draft_json ? (JSON.parse(String(row.draft_json)) as SyllabusDraft) : null,
          error: row.error == null ? null : String(row.error),
        };
      },
      updateDraft(userId: string, syllabusId: string, draft: SyllabusDraft): Syllabus | undefined {
        const existing = db
          .prepare("SELECT * FROM syllabi WHERE id = ? AND user_id = ?")
          .get(syllabusId, userId);
        if (!existing) return undefined;

        db.prepare(
          "UPDATE syllabi SET draft_json = ?, status = 'draft', error = NULL WHERE id = ? AND user_id = ?",
        ).run(JSON.stringify(draft), syllabusId, userId);

        return {
          id: String(existing.id),
          filename: String(existing.filename),
          status: "draft",
          draft,
          error: null,
        };
      },
    },
    eventsInRange(userId: string, from?: string, to?: string): CalendarEvent[] {
      const conditions: string[] = ["c.user_id = ?"];
      const params: unknown[] = [userId];

      if (from) {
        conditions.push("d.due_date >= ?");
        params.push(from);
      }
      if (to) {
        conditions.push("d.due_date <= ?");
        params.push(to);
      }

      const rows = db
        .prepare(
          `SELECT d.*, c.id AS course_id, c.code AS course_code, c.color AS course_color
           FROM deadlines d
           JOIN courses c ON c.id = d.course_id
           WHERE ${conditions.join(" AND ")}
           ORDER BY d.due_date ASC`,
        )
        .all(...params);

      return rows.map((r) => ({
        id: String(r.id),
        date: String(r.due_date),
        time: r.due_time == null ? null : String(r.due_time),
        title: String(r.title),
        category: String(r.category),
        weight: r.weight == null ? null : Number(r.weight),
        source: (String(r.source) as Source) || "Manual",
        completed: Boolean(Number(r.completed)),
        course: {
          id: String(r.course_id),
          code: String(r.course_code),
          color: String(r.course_color),
        },
      }));
    },
    confirmSyllabus(userId: string, syllabusId: string): Course | undefined {
      const sylRow = db
        .prepare("SELECT * FROM syllabi WHERE id = ? AND user_id = ?")
        .get(syllabusId, userId);
      if (!sylRow || !sylRow.draft_json) return undefined;

      const draft = JSON.parse(String(sylRow.draft_json)) as SyllabusDraft;
      const code = draft.course.code.trim();
      const title = draft.course.title.trim();
      const term = draft.course.term?.trim() || null;

      let courseId = "";
      db.exec("BEGIN;");
      try {
        const existingCourse = db
          .prepare("SELECT * FROM courses WHERE user_id = ? AND lower(code) = ?")
          .get(userId, code.toLowerCase());

        if (!existingCourse) {
          const countRow = db
            .prepare("SELECT COUNT(*) AS cnt FROM courses WHERE user_id = ?")
            .get(userId);
          const idx = Number(countRow?.cnt ?? 0);
          courseId = crypto.randomUUID();
          const color = PALETTE[idx % PALETTE.length];
          db.prepare(
            "INSERT INTO courses (id, user_id, code, title, term, color) VALUES (?, ?, ?, ?, ?, ?)",
          ).run(courseId, userId, code, title, term, color);
        } else {
          courseId = String(existingCourse.id);
          db.prepare("UPDATE courses SET code = ?, title = ?, term = ? WHERE id = ?").run(
            code,
            title,
            term,
            courseId,
          );
        }

        db.prepare("DELETE FROM grading_weights WHERE course_id = ?").run(courseId);
        for (const gw of draft.gradingWeights) {
          db.prepare(
            "INSERT INTO grading_weights (id, course_id, category, weight) VALUES (?, ?, ?, ?)",
          ).run(crypto.randomUUID(), courseId, gw.category.trim(), Number(gw.weight));
        }

        db.prepare("DELETE FROM deadlines WHERE course_id = ? AND source = 'Syllabus'").run(
          courseId,
        );
        for (const item of draft.deadlines) {
          db.prepare(
            `INSERT INTO deadlines (id, course_id, title, category, due_date, due_time, weight, source, completed)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Syllabus', 0)`,
          ).run(
            crypto.randomUUID(),
            courseId,
            item.title.trim(),
            item.category.trim(),
            item.dueDate,
            item.dueTime ?? null,
            item.weight ?? null,
          );
        }

        db.prepare("UPDATE syllabi SET status = 'confirmed', course_id = ? WHERE id = ?").run(
          courseId,
          syllabusId,
        );

        db.exec("COMMIT;");
      } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
      }

      const updatedCourse = db
        .prepare("SELECT * FROM courses WHERE id = ? AND user_id = ?")
        .get(courseId, userId);
      return updatedCourse ? loadCourseDetails(updatedCourse) : undefined;
    },
  };
}
