import { NextFunction, Request, Response } from "express";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 200;

type Entry = {
  count: number;
  resetAt: number;
};

const rateStore = new Map<string, Entry>();

export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const origin =
    process.env.ALLOWED_ORIGIN === "*"
      ? "*"
      : process.env.ALLOWED_ORIGIN || "*";

  res.header("Access-Control-Allow-Origin", origin);
  res.header(
    "Access-Control-Allow-Methods",
    "GET,POST,PATCH,PUT,DELETE,OPTIONS"
  );
  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Accept"
  );

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
}

export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const key = req.ip || "unknown";
  const now = Date.now();

  const existing = rateStore.get(key);

  if (!existing || existing.resetAt <= now) {
    rateStore.set(key, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    next();
    return;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({ error: "Too many requests. Please slow down." });
    return;
  }

  existing.count += 1;
  rateStore.set(key, existing);
  next();
}

