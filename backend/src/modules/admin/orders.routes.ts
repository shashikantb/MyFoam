import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

async function ensureInvoice(orderId: number) {
  const existing = await prisma.invoice.findUnique({
    where: { orderId },
  });
  if (existing) {
    return existing;
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });
  if (!order) {
    return null;
  }

  const gstConfig = await prisma.gstConfig.findFirst({
    orderBy: { createdAt: "desc" },
  });

  let invoiceNumber: string;

  if (gstConfig) {
    const next = gstConfig.nextInvoiceNumber;
    invoiceNumber =
      gstConfig.invoicePrefix +
      String(next).padStart(5, "0");
    await prisma.gstConfig.update({
      where: { id: gstConfig.id },
      data: { nextInvoiceNumber: next + 1 },
    });
  } else {
    invoiceNumber = "INV" + Date.now().toString();
  }

  const invoice = await prisma.invoice.create({
    data: {
      orderId,
      invoiceNumber,
      gstAmount: order.gstAmount ?? 0,
    },
  });

  return invoice;
}

router.use(authMiddleware, requireRole("ADMIN"));

router.get("/", async (req: AuthenticatedRequest, res: Response) => {
  const { status, customerId, salesmanId } = req.query;

  const where: any = {};
  if (typeof status === "string") {
    where.status = status.toUpperCase();
  }
  if (typeof customerId === "string") {
    const id = Number(customerId);
    if (Number.isFinite(id)) {
      where.customerId = id;
    }
  }
  if (typeof salesmanId === "string") {
    const id = Number(salesmanId);
    if (Number.isFinite(id)) {
      where.salesmanId = id;
    }
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      items: true,
      invoice: true,
      salesman: {
        select: {
          id: true,
          name: true,
          email: true,
          commissionRate: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json({ items: orders });
});

router.delete("/", async (_req: AuthenticatedRequest, res: Response) => {
  // Collect order IDs first to safely delete dependent data
  const orders = await prisma.order.findMany({
    select: { id: true },
  });
  const orderIds = orders.map((o) => o.id);

  if (orderIds.length === 0) {
    res.json({ success: true, deleted: { orders: 0, items: 0, payments: 0, invoices: 0 } });
    return;
  }

  const [items, payments, invoices] = await Promise.all([
    prisma.orderItem.deleteMany({
      where: { orderId: { in: orderIds } },
    }),
    prisma.payment.deleteMany({
      where: { orderId: { in: orderIds } },
    }),
    prisma.invoice.deleteMany({
      where: { orderId: { in: orderIds } },
    }),
  ]);

  const ordersDeleted = await prisma.order.deleteMany({
    where: { id: { in: orderIds } },
  });

  res.json({
    success: true,
    deleted: {
      orders: ordersDeleted.count,
      items: items.count,
      payments: payments.count,
      invoices: invoices.count,
    },
  });
});

router.get("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      invoice: true,
      customer: true,
      shippingAddress: true,
      billingAddress: true,
    },
  });

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(order);
});

router.patch("/:id/status", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const { status, paymentStatus } = req.body as {
    status?: string;
    paymentStatus?: string;
  };

  const data: any = {};
  if (typeof status === "string") {
    data.status = status.toUpperCase();
  }
  if (typeof paymentStatus === "string") {
    data.paymentStatus = paymentStatus.toUpperCase();
  }

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const order = await prisma.order.update({
    where: { id },
    data,
    include: { items: true, customer: true, invoice: true },
  });

  if (order.paymentStatus === "PAID") {
    await ensureInvoice(order.id);
  }

  res.json(order);
});

router.patch(
  "/:id/tracking",
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }

    const { trackingId, trackingUrl } = req.body as {
      trackingId?: string;
      trackingUrl?: string;
    };

    const data: any = {};
    if (typeof trackingId === "string") {
      data.trackingId = trackingId;
    }
    if (typeof trackingUrl === "string") {
      data.trackingUrl = trackingUrl;
    }

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const order = await prisma.order.update({
      where: { id },
      data,
      include: { items: true, invoice: true },
    });

    res.json(order);
  }
);

router.patch(
  "/:id/assign-salesman",
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }

    const { salesmanId } = req.body as { salesmanId?: number };
    if (!Number.isFinite(Number(salesmanId))) {
      res.status(400).json({ error: "Invalid salesman id" });
      return;
    }

    const salesman = await prisma.user.findFirst({
      where: {
        id: Number(salesmanId),
        role: "SALESMAN",
        isActive: true,
      },
    });

    if (!salesman) {
      res.status(400).json({ error: "Salesman not found or inactive" });
      return;
    }

    const order = await prisma.order.update({
      where: { id },
      data: { salesmanId: salesman.id },
      include: { items: true },
    });

    res.json(order);
  }
);

router.get("/:id/invoice", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: { invoice: true },
  });

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  let invoice = order.invoice;
  if (!invoice) {
    invoice = await ensureInvoice(order.id);
  }

  if (!invoice) {
    res.status(500).json({ error: "Failed to create invoice" });
    return;
  }

  res.json(invoice);
});

export default router;
