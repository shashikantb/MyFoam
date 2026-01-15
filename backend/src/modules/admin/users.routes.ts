import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import { hashPassword } from "../auth/auth.service";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("ADMIN"));

router.get("/", async (req: AuthenticatedRequest, res: Response) => {
  const { role, isActive } = req.query;

  const where: any = {};
  if (role) {
    where.role = String(role).toUpperCase();
  }
  if (typeof isActive === "string") {
    where.isActive = isActive === "true";
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  res.json({
    items: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      lastLoginAt: (u as any).lastLoginAt ?? null,
    })),
  });
});

router.get("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: (user as any).lastLoginAt ?? null,
  });
});

router.post("/", async (req: AuthenticatedRequest, res: Response) => {
  const { name, email, password, role, commissionRate } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
    commissionRate?: number;
  };

  if (!name || !email || !password || !role) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const normalizedRole = role.toUpperCase();
  if (!["ADMIN", "SALESMAN", "MARKETING", "CUSTOMER"].includes(normalizedRole)) {
    res.status(400).json({ error: "Invalid role" });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  const passwordHash = await hashPassword(password);

  const data: any = {
    name,
    email,
    passwordHash,
    role: normalizedRole as any,
  };

  if (typeof commissionRate === "number" && Number.isFinite(commissionRate)) {
    data.commissionRate = commissionRate;
  }

  const user = await prisma.user.create({
    data,
  });

  res.status(201).json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    commissionRate: user.commissionRate,
  });
});

router.patch("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  const { name, email, role, commissionRate, isActive, password } = req.body as {
    name?: string;
    email?: string;
    role?: string;
    commissionRate?: number;
    isActive?: boolean;
    password?: string;
  };

  const data: any = {};

  if (typeof name === "string" && name.trim()) {
    data.name = name.trim();
  }
  if (typeof email === "string" && email.trim()) {
    data.email = email.trim();
  }
  if (typeof role === "string") {
    const normalizedRole = role.toUpperCase();
    if (["ADMIN", "SALESMAN", "MARKETING", "CUSTOMER"].includes(normalizedRole)) {
      data.role = normalizedRole as any;
    }
  }
  if (typeof commissionRate === "number" && Number.isFinite(commissionRate)) {
    data.commissionRate = commissionRate;
  } else if (commissionRate === null) {
    data.commissionRate = null;
  }
  if (typeof isActive === "boolean") {
    data.isActive = isActive;
  }
  if (typeof password === "string" && password.length > 0) {
    data.passwordHash = await hashPassword(password);
  }

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  try {
    const user = await prisma.user.update({
      where: { id },
      data,
    });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      commissionRate: user.commissionRate,
    });
  } catch (e: any) {
    if (e.code === "P2002") {
      res.status(409).json({ error: "Email already in use" });
    } else {
      console.error(e);
      res.status(500).json({ error: "Failed to update user" });
    }
  }
});

export default router;
