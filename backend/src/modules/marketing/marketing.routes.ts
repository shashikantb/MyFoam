import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("MARKETING"));

router.get(
  "/coupons",
  async (req: AuthenticatedRequest, res: Response) => {
    const items = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
      include: { campaign: true },
    });

    res.json({ items });
  }
);

router.post(
  "/coupons",
  async (req: AuthenticatedRequest, res: Response) => {
    const {
      code,
      description,
      discountPercent,
      discountAmount,
      minOrderTotal,
      maxDiscountAmount,
      validFrom,
      validTo,
      isActive,
      campaignId,
    } = req.body as {
      code?: string;
      description?: string;
      discountPercent?: number;
      discountAmount?: number;
      minOrderTotal?: number;
      maxDiscountAmount?: number;
      validFrom?: string;
      validTo?: string;
      isActive?: boolean;
      campaignId?: number;
    };

    if (!code) {
      res.status(400).json({ error: "Code is required" });
      return;
    }

    const data: any = {
      code,
      description: description || null,
      discountPercent:
        typeof discountPercent === "number" ? discountPercent : null,
      discountAmount:
        typeof discountAmount === "number" ? discountAmount : null,
      minOrderTotal:
        typeof minOrderTotal === "number" ? minOrderTotal : null,
      maxDiscountAmount:
        typeof maxDiscountAmount === "number" ? maxDiscountAmount : null,
    };

    if (typeof isActive === "boolean") {
      data.isActive = isActive;
    }

    if (typeof campaignId === "number") {
      data.campaignId = campaignId;
    }

    if (typeof validFrom === "string" && validFrom) {
      const d = new Date(validFrom);
      if (!Number.isNaN(d.getTime())) {
        data.validFrom = d;
      }
    }

    if (typeof validTo === "string" && validTo) {
      const d = new Date(validTo);
      if (!Number.isNaN(d.getTime())) {
        data.validTo = d;
      }
    }

    const coupon = await prisma.coupon.create({ data });

    res.status(201).json(coupon);
  }
);

router.patch(
  "/coupons/:id",
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid coupon id" });
      return;
    }

    const {
      description,
      discountPercent,
      discountAmount,
      minOrderTotal,
      maxDiscountAmount,
      validFrom,
      validTo,
      isActive,
      campaignId,
    } = req.body as {
      description?: string;
      discountPercent?: number;
      discountAmount?: number;
      minOrderTotal?: number;
      maxDiscountAmount?: number;
      validFrom?: string | null;
      validTo?: string | null;
      isActive?: boolean;
      campaignId?: number | null;
    };

    const data: any = {};

    if (typeof description === "string") {
      data.description = description;
    }
    if (typeof discountPercent === "number") {
      data.discountPercent = discountPercent;
    }
    if (typeof discountAmount === "number") {
      data.discountAmount = discountAmount;
    }
    if (typeof minOrderTotal === "number") {
      data.minOrderTotal = minOrderTotal;
    }
    if (typeof maxDiscountAmount === "number") {
      data.maxDiscountAmount = maxDiscountAmount;
    }
    if (typeof isActive === "boolean") {
      data.isActive = isActive;
    }
    if (typeof campaignId === "number") {
      data.campaignId = campaignId;
    }
    if (campaignId === null) {
      data.campaignId = null;
    }

    if (validFrom === null) {
      data.validFrom = null;
    } else if (typeof validFrom === "string" && validFrom) {
      const d = new Date(validFrom);
      if (!Number.isNaN(d.getTime())) {
        data.validFrom = d;
      }
    }

    if (validTo === null) {
      data.validTo = null;
    } else if (typeof validTo === "string" && validTo) {
      const d = new Date(validTo);
      if (!Number.isNaN(d.getTime())) {
        data.validTo = d;
      }
    }

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const updated = await prisma.coupon.update({
      where: { id },
      data,
      include: { campaign: true },
    });

    res.json(updated);
  }
);

router.get(
  "/campaigns",
  async (_req: AuthenticatedRequest, res: Response) => {
    const items = await prisma.campaign.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json({ items });
  }
);

router.post(
  "/campaigns",
  async (req: AuthenticatedRequest, res: Response) => {
    const { name, description, status, startsAt, endsAt } = req.body as {
      name?: string;
      description?: string;
      status?: string;
      startsAt?: string;
      endsAt?: string;
    };

    if (!name) {
      res.status(400).json({ error: "Name is required" });
      return;
    }

    const data: any = {
      name,
      description: description || null,
    };

    if (typeof status === "string") {
      data.status = status.toUpperCase();
    }

    if (typeof startsAt === "string" && startsAt) {
      const d = new Date(startsAt);
      if (!Number.isNaN(d.getTime())) {
        data.startsAt = d;
      }
    }

    if (typeof endsAt === "string" && endsAt) {
      const d = new Date(endsAt);
      if (!Number.isNaN(d.getTime())) {
        data.endsAt = d;
      }
    }

    const campaign = await prisma.campaign.create({ data });

    res.status(201).json(campaign);
  }
);

router.patch(
  "/campaigns/:id",
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid campaign id" });
      return;
    }

    const { name, description, status, startsAt, endsAt } = req.body as {
      name?: string;
      description?: string;
      status?: string;
      startsAt?: string | null;
      endsAt?: string | null;
    };

    const data: any = {};

    if (typeof name === "string") {
      data.name = name;
    }
    if (typeof description === "string") {
      data.description = description;
    }
    if (typeof status === "string") {
      data.status = status.toUpperCase();
    }

    if (startsAt === null) {
      data.startsAt = null;
    } else if (typeof startsAt === "string" && startsAt) {
      const d = new Date(startsAt);
      if (!Number.isNaN(d.getTime())) {
        data.startsAt = d;
      }
    }

    if (endsAt === null) {
      data.endsAt = null;
    } else if (typeof endsAt === "string" && endsAt) {
      const d = new Date(endsAt);
      if (!Number.isNaN(d.getTime())) {
        data.endsAt = d;
      }
    }

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const updated = await prisma.campaign.update({
      where: { id },
      data,
    });

    res.json(updated);
  }
);

router.get(
  "/analytics",
  async (_req: AuthenticatedRequest, res: Response) => {
    const [couponCounts, campaignCounts, couponOrders] = await Promise.all([
      prisma.coupon.count(),
      prisma.coupon.count({ where: { isActive: true } }),
      prisma.order.count({ where: { couponCode: { not: null } } }),
    ]);

    res.json({
      totalCoupons: couponCounts,
      activeCoupons: campaignCounts,
      ordersWithCoupons: couponOrders,
    });
  }
);

export default router;
