// Benjamin Martinez

import bcrypt from "bcryptjs";
import { Router, type Response } from "express";
import { getStore } from "../db/store.js";
import { requireAuth, signToken, type AuthRequest } from "../middleware/auth.js";

const router = Router();

function fail(res: Response, status: number, message: string): void {
  res.status(status).json({ message, error: message });
}

async function handleRegister(req: AuthRequest, res: Response): Promise<void> {
  const { username, email, password } = req.body as {
    username?: unknown;
    email?: unknown;
    password?: unknown;
  };

  if (
    typeof username !== "string" ||
    !username.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    password.length < 6
  ) {
    fail(res, 400, "username, email, and password (min 6 chars) are required");
    return;
  }

  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (getStore().users.findByUsername(cleanUsername)) {
    fail(res, 409, "Username already in use");
    return;
  }

  if (getStore().users.findByEmail(cleanEmail)) {
    fail(res, 409, "Email already in use");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = getStore().users.create({
    username: cleanUsername,
    email: cleanEmail,
    passwordHash,
  });

  const token = signToken(created.id);
  res.status(201).json({
    token,
    user: {
      id: created.id,
      username: created.username,
      email: created.email,
    },
  });
}

router.post("/signup", handleRegister);
router.post("/register", handleRegister);

router.post("/login", async (req: AuthRequest, res: Response): Promise<void> => {
  const { identifier, email, username, password } = req.body as {
    identifier?: unknown;
    email?: unknown;
    username?: unknown;
    password?: unknown;
  };

  const loginKey =
    typeof username === "string" && username.trim()
      ? username.trim()
      : typeof identifier === "string" && identifier.trim()
        ? identifier.trim()
        : typeof email === "string" && email.trim()
          ? email.trim()
          : "";

  if (!loginKey || typeof password !== "string" || !password) {
    fail(res, 400, "username and password are required");
    return;
  }

  const user = loginKey.includes("@")
    ? getStore().users.findByEmail(loginKey)
    : getStore().users.findByUsername(loginKey);

  if (!user || !user.passwordHash) {
    fail(res, 401, "Invalid credentials");
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    fail(res, 401, "Invalid credentials");
    return;
  }

  const token = signToken(user.id);
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
    },
  });
});

router.get("/me", requireAuth, (req: AuthRequest, res: Response): void => {
  res.json({ user: req.user });
});

export default router;
