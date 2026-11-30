// Benjamin Martinez

import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { getStore } from "../db/store.js";
import type { User } from "../types.js";

export interface AuthRequest extends Request {
  user?: User;
}

interface JwtPayload {
  sub?: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === "replace-with-a-long-random-secret") {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, getJwtSecret(), { expiresIn: "7d" });
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.header("authorization") ?? req.header("Authorization");
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid authorization token" });
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Missing authorization token" });
    return;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    if (!decoded.sub) {
      res.status(401).json({ error: "Invalid token payload" });
      return;
    }

    const found = getStore().users.findById(decoded.sub);
    if (!found) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    req.user = {
      id: found.id,
      username: found.username,
      email: found.email,
    };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
