import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
} from "../../middleware/auth";
import {
  hashPassword,
  issueTokens,
  rotateRefreshToken,
  verifyPassword,
  revokeRefreshToken,
} from "./auth.service";

const router = Router();

router.post("/signup", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || !email || !password) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: "Email already in use" });
      return;
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "CUSTOMER",
      },
    });

    const tokens = await issueTokens(user.id, user.role);

    res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
      ...tokens,
    });
  } catch (error) {
    res.status(500).json({ error: "Signup failed" });
  }
});

router.post("/login", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      res.status(400).json({ error: "Missing credentials" });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const tokens = await issueTokens(user.id, user.role);

    try {
      await (prisma as any).user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });
    } catch {
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
      ...tokens,
    });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

router.post("/refresh", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (!refreshToken) {
      res.status(400).json({ error: "Missing refresh token" });
      return;
    }

    const record = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (
      !record ||
      record.revoked ||
      record.expiresAt < new Date() ||
      !record.user.isActive
    ) {
      res.status(401).json({ error: "Invalid refresh token" });
      return;
    }

    const user = { id: record.user.id, role: record.user.role as any };
    const rotated = await rotateRefreshToken(refreshToken, user);

    if (!rotated) {
      res.status(401).json({ error: "Invalid refresh token" });
      return;
    }

    res.json(rotated);
  } catch (error) {
    res.status(500).json({ error: "Refresh failed" });
  }
});

router.post("/logout", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Logout failed" });
  }
});

router.get("/me", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
  });

  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  });
});

export default router;
