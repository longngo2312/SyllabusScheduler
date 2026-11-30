// Benjamin Martinez

import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { initStore } from "./db/store.js";
import authRoutes from "./routes/auth.js";
import coursesRoutes from "./routes/courses.js";
import deadlinesRoutes from "./routes/deadlines.js";
import eventsRoutes from "./routes/events.js";
import syllabiRoutes from "./routes/syllabi.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());
app.get("/api/health", (_req: Request, res: Response) => res.json({ ok: true }));
app.use("/api", authRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/courses", coursesRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/syllabi", syllabiRoutes);
app.use("/api", deadlinesRoutes);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error", error: "Internal server error" });
});

await initStore();
app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
