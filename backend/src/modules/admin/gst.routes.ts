import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("ADMIN"));

router.get("/config", async (_req: AuthenticatedRequest, res: Response) => {
  const config = await prisma.gstConfig.findFirst({
    orderBy: { createdAt: "desc" },
  });

  res.json(config);
});

router.post("/config", async (req: AuthenticatedRequest, res: Response) => {
  const { gstRatePercent, invoicePrefix, salesCommissionPercent } = req.body as {
    gstRatePercent?: number;
    invoicePrefix?: string;
    salesCommissionPercent?: number;
  };

  if (typeof gstRatePercent !== "number" || !Number.isFinite(gstRatePercent)) {
    res.status(400).json({ error: "gstRatePercent must be a number" });
    return;
  }

  const data: any = { gstRatePercent };

  if (typeof invoicePrefix === "string" && invoicePrefix) {
    data.invoicePrefix = invoicePrefix;
  }
  if (typeof salesCommissionPercent === "number" && Number.isFinite(salesCommissionPercent)) {
    data.salesCommissionPercent = salesCommissionPercent;
  }

  const config = await prisma.gstConfig.create({ data });

  res.status(201).json(config);
});

export default router;
