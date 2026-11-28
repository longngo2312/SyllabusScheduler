// Benjamin Martinez

import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { users, type UserRecord } from "../store/memoryStore.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";

function toPublicUser(user: UserRecord) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
  };
}

/** Usernames are unique case-insensitively: "Jack" and "jack" are the same account. */
function sameUsername(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

function signToken(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
}

router.post("/signup", async (req, res) => {
  const { username, email, password } = req.body ?? {};
  if (!username || !email || !password) {
    res.status(400).json({ message: "username, email, and password are required" });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const trimmedUsername = String(username).trim();
  if (users.some((u) => sameUsername(u.username, trimmedUsername))) {
    res.status(409).json({ message: "That username is already taken." });
    return;
  }
  if (users.some((u) => u.email === normalizedEmail)) {
    res.status(409).json({ message: "An account with that email already exists." });
    return;
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const user: UserRecord = {
    id: String(users.length + 1),
    username: trimmedUsername,
    email: normalizedEmail,
    passwordHash,
  };
  users.push(user);

  const token = signToken(user.id);
  res.status(201).json({ token, user: toPublicUser(user) });
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    res.status(400).json({ message: "username and password are required" });
    return;
  }

  const user = users.find((u) => sameUsername(u.username, String(username).trim()));
  // Same message for unknown user and wrong password, so usernames can't be probed.
  if (!user?.passwordHash || !(await bcrypt.compare(String(password), user.passwordHash))) {
    res.status(401).json({ message: "Invalid username or password." });
    return;
  }

  const token = signToken(user.id);
  res.json({ token, user: toPublicUser(user) });
});

// Returns authenticated user profile for session checks
router.get("/me", requireAuth, (req: AuthRequest, res) => {
  const user = users.find((u) => u.id === req.userId);
  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  res.json({ user: toPublicUser(user) });
});

export default router;
