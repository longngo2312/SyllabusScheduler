// Starts the backend (:4000) and the frontend (Vite) together. Ctrl+C stops both.
// Run from the repo root: npm run dev
import { spawn } from "node:child_process";

for (const dir of ["backend", "frontend-vite"])
  spawn("npm run dev", { cwd: new URL(dir, import.meta.url), stdio: "inherit", shell: true });
