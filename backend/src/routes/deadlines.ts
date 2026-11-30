// Benjamin Martinez

import { Router, type Response } from "express";
import { getStore } from "../db/store.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.post("/courses/:courseId/deadlines", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const courseId = String(req.params.courseId);
  const { title, category, dueDate, dueTime, weight } = req.body as {
    title?: unknown;
    category?: unknown;
    dueDate?: unknown;
    dueTime?: unknown;
    weight?: unknown;
  };

  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof dueDate !== "string" ||
    !dueDate.trim()
  ) {
    res.status(400).json({ error: "title, category, and dueDate are required" });
    return;
  }

  const course = getStore().courses.findById(userId, courseId);
  if (!course) {
    res.status(404).json({ error: "Course not found" });
    return;
  }

  const created = getStore().deadlines.create(userId, courseId, {
    title: title.trim(),
    category: category.trim(),
    dueDate: dueDate.trim(),
    dueTime: typeof dueTime === "string" && dueTime.trim() ? dueTime.trim() : null,
    weight: typeof weight === "number" && Number.isFinite(weight) ? weight : null,
  });

  if (!created) {
    res.status(404).json({ error: "Course not found" });
    return;
  }

  res.status(201).json({ deadline: created });
});

router.patch("/deadlines/:id", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const deadlineId = String(req.params.id);
  const { title, category, dueDate, dueTime, weight, completed } = req.body as {
    title?: unknown;
    category?: unknown;
    dueDate?: unknown;
    dueTime?: unknown;
    weight?: unknown;
    completed?: unknown;
  };

  if (title !== undefined && (typeof title !== "string" || !title.trim())) {
    res.status(400).json({ error: "title must be a non-empty string" });
    return;
  }

  if (category !== undefined && (typeof category !== "string" || !category.trim())) {
    res.status(400).json({ error: "category must be a non-empty string" });
    return;
  }

  if (dueDate !== undefined && (typeof dueDate !== "string" || !dueDate.trim())) {
    res.status(400).json({ error: "dueDate must be a non-empty string" });
    return;
  }

  if (dueTime !== undefined && dueTime !== null && typeof dueTime !== "string") {
    res.status(400).json({ error: "dueTime must be a string or null" });
    return;
  }

  if (
    weight !== undefined &&
    weight !== null &&
    (typeof weight !== "number" || !Number.isFinite(weight))
  ) {
    res.status(400).json({ error: "weight must be a finite number or null" });
    return;
  }

  if (completed !== undefined && typeof completed !== "boolean") {
    res.status(400).json({ error: "completed must be a boolean" });
    return;
  }

  const updated = getStore().deadlines.update(userId, deadlineId, {
    ...(typeof title === "string" ? { title: title.trim() } : {}),
    ...(typeof category === "string" ? { category: category.trim() } : {}),
    ...(typeof dueDate === "string" ? { dueDate: dueDate.trim() } : {}),
    ...(dueTime !== undefined ? { dueTime: typeof dueTime === "string" ? dueTime.trim() : null } : {}),
    ...(weight !== undefined ? { weight: typeof weight === "number" ? weight : null } : {}),
    ...(typeof completed === "boolean" ? { completed } : {}),
  });

  if (!updated) {
    res.status(404).json({ error: "Deadline not found" });
    return;
  }

  res.json({ deadline: updated });
});

router.delete("/deadlines/:id", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const deadlineId = String(req.params.id);

  const removed = getStore().deadlines.remove(userId, deadlineId);
  if (!removed) {
    res.status(404).json({ error: "Deadline not found" });
    return;
  }

  res.status(204).send();
});

export default router;
