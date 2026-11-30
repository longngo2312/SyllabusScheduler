// Benjamin Martinez

import { Router, type Response } from "express";
import { getStore } from "../db/store.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", (req: AuthRequest, res: Response): void => {
  const userId = req.user!.id;
  const from = typeof req.query.from === "string" && req.query.from.trim() ? req.query.from.trim() : undefined;
  const to = typeof req.query.to === "string" && req.query.to.trim() ? req.query.to.trim() : undefined;

  const events = getStore().eventsInRange(userId, from, to);
  res.json({ events });
});

export default router;
