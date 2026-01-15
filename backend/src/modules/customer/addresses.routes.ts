import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("CUSTOMER"));

router.get("/", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const items = await prisma.address.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
  });

  res.json({ items });
});

router.post("/", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { line1, line2, city, state, pincode, country, phone } = req.body as {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
    phone?: string;
  };

  if (!line1 || !city || !state || !pincode || !country || !phone) {
    res.status(400).json({ error: "Missing required address fields" });
    return;
  }

  const address = await prisma.address.create({
    data: {
      userId: req.user.id,
      line1,
      line2: line2 || "",
      city,
      state,
      pincode,
      country,
      phone,
    },
  });

  res.status(201).json(address);
});

router.put("/:id", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid address id" });
    return;
  }

  const { line1, line2, city, state, pincode, country, phone } = req.body as {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
    phone?: string;
  };

  const existing = await prisma.address.findFirst({
    where: {
      id,
      userId: req.user.id,
    },
  });

  if (!existing) {
    res.status(404).json({ error: "Address not found" });
    return;
  }

  const address = await prisma.address.update({
    where: { id },
    data: {
      line1: line1 ?? existing.line1,
      line2: line2 ?? existing.line2,
      city: city ?? existing.city,
      state: state ?? existing.state,
      pincode: pincode ?? existing.pincode,
      country: country ?? existing.country,
      phone: phone ?? existing.phone,
    },
  });

  res.json(address);
});

router.delete("/:id", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid address id" });
    return;
  }

  const existing = await prisma.address.findFirst({
    where: {
      id,
      userId: req.user.id,
    },
  });

  if (!existing) {
    res.status(404).json({ error: "Address not found" });
    return;
  }

  await prisma.address.delete({ where: { id } });
  res.status(204).send();
});

export default router;

