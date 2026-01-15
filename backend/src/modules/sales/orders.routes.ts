import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("SALESMAN"));

router.get("/", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const orders = await prisma.order.findMany({
    where: { salesmanId: req.user.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  res.json({ items: orders });
});

router.get("/summary", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
  });

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const commissionRate = user.commissionRate ?? 0;
  const now = new Date();
  const startOfDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todayOrders, monthOrders] = await Promise.all([
    prisma.order.findMany({
      where: {
        salesmanId: req.user.id,
        status: "DELIVERED",
        paymentStatus: "PAID",
        createdAt: { gte: startOfDay },
      },
    }),
    prisma.order.findMany({
      where: {
        salesmanId: req.user.id,
        status: "DELIVERED",
        paymentStatus: "PAID",
        createdAt: { gte: startOfMonth },
      },
    }),
  ]);

  const sumTotal = (orders: { total: number | null }[]) =>
    orders.reduce((acc, order) => acc + (order.total ?? 0), 0);

  const todaySales = sumTotal(todayOrders);
  const monthSales = sumTotal(monthOrders);

  res.json({
    commissionRate,
    today: {
      orderCount: todayOrders.length,
      salesTotal: todaySales,
      commissionTotal: todaySales * commissionRate,
    },
    month: {
      orderCount: monthOrders.length,
      salesTotal: monthSales,
      commissionTotal: monthSales * commissionRate,
    },
  });
});

router.get("/:id", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const order = await prisma.order.findFirst({
    where: {
      id,
      salesmanId: req.user.id,
    },
    include: { items: true },
  });

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(order);
});

router.patch("/:id/status", async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const { status } = req.body as { status?: string };
  if (typeof status !== "string") {
    res.status(400).json({ error: "Missing status" });
    return;
  }

  const order = await prisma.order.findFirst({
    where: { id, salesmanId: req.user.id },
  });

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: status.toUpperCase() as any },
    include: { items: true },
  });

  res.json(updated);
});

export default router;
