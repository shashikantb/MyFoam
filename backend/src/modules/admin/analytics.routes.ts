import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("ADMIN"));

router.get("/summary", async (_req: AuthenticatedRequest, res: Response) => {
  const [totalOrders, paidOrders, totalProducts, totalCustomers, salesman] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { paymentStatus: "PAID" },
      }),
      prisma.product.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.order.groupBy({
        by: ["salesmanId"],
        where: {
          salesmanId: { not: null },
          paymentStatus: "PAID",
        },
        _sum: { total: true },
        _count: { _all: true },
      }),
    ]);

  const topSalesmen = await Promise.all(
    salesman
      .filter((s) => s.salesmanId !== null)
      .map(async (s) => {
        const user = await prisma.user.findUnique({
          where: { id: s.salesmanId as number },
        });
        return {
          salesmanId: s.salesmanId,
          name: user?.name ?? `Salesman #${s.salesmanId}`,
          orderCount: s._count._all,
          salesTotal: s._sum.total ?? 0,
        };
      })
  );

  res.json({
    totalOrders,
    totalRevenue: paidOrders._sum.total ?? 0,
    totalProducts,
    totalCustomers,
    topSalesmen,
  });
});

export default router;

