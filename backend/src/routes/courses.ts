// Benjamin Martinez

import { Router, type Response } from "express";
import { getStore } from "../db/store.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

function fail(res: Response, status: number, message: string): void {
  res.status(status).json({ message, error: message });
}

router.get("/", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const term = typeof req.query.term === "string" ? req.query.term : undefined;

  const list = getStore().courses.list(userId, { q, term });
  res.json({ courses: list });
});

router.get("/:id", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const courseId = String(req.params.id);

  const course = getStore().courses.findById(userId, courseId);
  if (!course) {
    fail(res, 404, "Course not found");
    return;
  }

  res.json({ course });
});

router.post("/", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const { code, title, term } = req.body as {
    code?: unknown;
    title?: unknown;
    term?: unknown;
  };

  if (typeof code !== "string" || !code.trim() || typeof title !== "string" || !title.trim()) {
    fail(res, 400, "code and title are required");
    return;
  }

  if (getStore().courses.findByCode(userId, code)) {
    fail(res, 409, `${code.trim()} already exists.`);
    return;
  }

  const created = getStore().courses.create(userId, {
    code: code.trim(),
    title: title.trim(),
    term: typeof term === "string" && term.trim() ? term.trim() : null,
  });

  res.status(201).json({ course: created });
});

function handleUpdateCourse(req: AuthRequest, res: Response): void {
  const userId = req.user!.id;
  const courseId = String(req.params.id);
  const { code, title, term } = req.body as {
    code?: unknown;
    title?: unknown;
    term?: unknown;
  };

  if (code !== undefined && (typeof code !== "string" || !code.trim())) {
    fail(res, 400, "code must be a non-empty string");
    return;
  }

  if (title !== undefined && (typeof title !== "string" || !title.trim())) {
    fail(res, 400, "title must be a non-empty string");
    return;
  }

  if (term !== undefined && term !== null && typeof term !== "string") {
    fail(res, 400, "term must be a string or null");
    return;
  }

  const clash = typeof code === "string" ? getStore().courses.findByCode(userId, code) : undefined;
  if (clash && clash.id !== courseId) {
    fail(res, 409, `${code} already exists.`);
    return;
  }

  const updated = getStore().courses.update(userId, courseId, {
    ...(typeof code === "string" ? { code: code.trim() } : {}),
    ...(typeof title === "string" ? { title: title.trim() } : {}),
    ...(term !== undefined ? { term: typeof term === "string" ? term.trim() : null } : {}),
  });

  if (!updated) {
    fail(res, 404, "Course not found");
    return;
  }

  res.json({ course: updated });
}

router.put("/:id", handleUpdateCourse);
router.patch("/:id", handleUpdateCourse);

router.delete("/:id", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const courseId = String(req.params.id);

  const removed = getStore().courses.remove(userId, courseId);
  if (!removed) {
    fail(res, 404, "Course not found");
    return;
  }

  res.status(204).send();
});

export default router;
