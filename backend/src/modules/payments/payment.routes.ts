import { Router, Request, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.get(
  "/gateways",
  authMiddleware,
  requireRole("ADMIN"),
  async (_req: AuthenticatedRequest, res: Response) => {
    const items = await prisma.paymentGatewayConfig.findMany({
      orderBy: { id: "asc" },
    });

    res.json({ items });
  }
);

router.post(
  "/gateways",
  authMiddleware,
  requireRole("ADMIN"),
  async (req: AuthenticatedRequest, res: Response) => {
    const {
      type,
      displayName,
      apiKey,
      secret,
      merchantId,
      environment,
      enabled,
    } = req.body as {
      type?: string;
      displayName?: string;
      apiKey?: string;
      secret?: string;
      merchantId?: string;
      environment?: string;
      enabled?: boolean;
    };

    if (!type || !displayName) {
      res
        .status(400)
        .json({ error: "type and displayName are required" });
      return;
    }

    const data: any = {
      type: type.toUpperCase(),
      displayName,
    };

    if (typeof apiKey === "string") {
      data.apiKey = apiKey;
    }
    if (typeof secret === "string") {
      data.secret = secret;
    }
    if (typeof merchantId === "string") {
      data.merchantId = merchantId;
    }
    if (typeof environment === "string") {
      data.environment = environment;
    }
    if (typeof enabled === "boolean") {
      data.enabled = enabled;
    }

    const gateway = await prisma.paymentGatewayConfig.create({
      data,
    });

    res.status(201).json(gateway);
  }
);

router.patch(
  "/gateways/:id",
  authMiddleware,
  requireRole("ADMIN"),
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid gateway id" });
      return;
    }

    const {
      displayName,
      apiKey,
      secret,
      merchantId,
      environment,
      enabled,
    } = req.body as {
      displayName?: string;
      apiKey?: string | null;
      secret?: string | null;
      merchantId?: string | null;
      environment?: string | null;
      enabled?: boolean;
    };

    const data: any = {};

    if (typeof displayName === "string") {
      data.displayName = displayName;
    }
    if (apiKey === null) {
      data.apiKey = null;
    } else if (typeof apiKey === "string") {
      data.apiKey = apiKey;
    }
    if (secret === null) {
      data.secret = null;
    } else if (typeof secret === "string") {
      data.secret = secret;
    }
    if (merchantId === null) {
      data.merchantId = null;
    } else if (typeof merchantId === "string") {
      data.merchantId = merchantId;
    }
    if (environment === null) {
      data.environment = null;
    } else if (typeof environment === "string") {
      data.environment = environment;
    }
    if (typeof enabled === "boolean") {
      data.enabled = enabled;
    }

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const gateway = await prisma.paymentGatewayConfig.update({
      where: { id },
      data,
    });

    res.json(gateway);
  }
);

router.post(
  "/initiate",
  authMiddleware,
  requireRole("CUSTOMER"),
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const { orderId, gatewayType } = req.body as {
      orderId?: number;
      gatewayType?: string;
    };

    if (!Number.isFinite(Number(orderId))) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }
    if (!gatewayType) {
      res.status(400).json({ error: "gatewayType is required" });
      return;
    }

    const order = await prisma.order.findFirst({
      where: {
        id: Number(orderId),
        customerId: req.user.id,
      },
    });

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const amount = order.total;

    const type = gatewayType.toUpperCase();

    if (type === "COD") {
      const payment = await prisma.payment.upsert({
        where: { orderId: order.id },
        update: {
          gatewayType: "COD",
          amount,
          status: "PENDING",
          method: "COD",
        },
        create: {
          orderId: order.id,
          gatewayType: "COD",
          amount,
          status: "PENDING",
          method: "COD",
        },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentMethod: "COD",
          paymentStatus: "PENDING",
        },
      });

      res.json({
        mode: "COD",
        orderId: order.id,
        paymentId: payment.id,
        amount,
        currency: payment.currency,
        status: payment.status,
      });
      return;
    }

    const gateway = await prisma.paymentGatewayConfig.findFirst({
      where: {
        type: type as any,
        enabled: true,
      },
    });

    if (!gateway) {
      res.status(400).json({ error: "Payment gateway not configured" });
      return;
    }

    if (type === "RAZORPAY") {
      if (!gateway.apiKey || !gateway.secret) {
        res.status(500).json({ error: "Razorpay keys not configured" });
        return;
      }

      const authToken = Buffer.from(
        gateway.apiKey + ":" + gateway.secret
      ).toString("base64");

      let razorpayOrderId: string | undefined;

      try {
        const response = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Basic ${authToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: Math.round(amount * 100),
            currency: "INR",
            receipt: order.orderNumber,
          }),
        });

        if (!response.ok) {
          res.status(502).json({ error: "Failed to create Razorpay order" });
          return;
        }

        const data = (await response.json()) as { id?: string };
        razorpayOrderId = data.id;
      } catch {
        res.status(502).json({ error: "Razorpay integration error" });
        return;
      }

      const payment = await prisma.payment.upsert({
        where: { orderId: order.id },
        update: {
          gatewayType: "RAZORPAY",
          amount,
          status: "PENDING",
          method: "ONLINE",
          providerOrderId: razorpayOrderId,
          gatewayConfigId: gateway.id,
        },
        create: {
          orderId: order.id,
          gatewayType: "RAZORPAY",
          amount,
          status: "PENDING",
          method: "ONLINE",
          providerOrderId: razorpayOrderId,
          gatewayConfigId: gateway.id,
        },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentMethod: "RAZORPAY",
          paymentStatus: "PENDING",
        },
      });

      res.json({
        mode: "RAZORPAY",
        orderId: order.id,
        paymentId: payment.id,
        amount,
        currency: payment.currency,
        razorpayOrderId,
        keyId: gateway.apiKey,
      });
      return;
    }

    if (type === "BILLDESK") {
      const payment = await prisma.payment.upsert({
        where: { orderId: order.id },
        update: {
          gatewayType: "BILLDESK",
          amount,
          status: "PENDING",
          method: "ONLINE",
          gatewayConfigId: gateway.id,
        },
        create: {
          orderId: order.id,
          gatewayType: "BILLDESK",
          amount,
          status: "PENDING",
          method: "ONLINE",
          gatewayConfigId: gateway.id,
        },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentMethod: "BILLDESK",
          paymentStatus: "PENDING",
        },
      });

      res.json({
        mode: "BILLDESK",
        orderId: order.id,
        paymentId: payment.id,
        amount,
        currency: payment.currency,
        redirectUrl: null,
      });
      return;
    }

    res.status(400).json({ error: "Unsupported gatewayType" });
  }
);

router.post(
  "/webhook/razorpay",
  async (req: Request, res: Response) => {
    const { orderId, paymentId, status } = req.body as {
      orderId?: number;
      paymentId?: string;
      status?: string;
    };

    if (!Number.isFinite(Number(orderId))) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }

    const order = await prisma.order.findUnique({
      where: { id: Number(orderId) },
    });

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const normalizedStatus = status ? status.toLowerCase() : "";

    const isPaid =
      normalizedStatus === "paid" || normalizedStatus === "captured";

    await prisma.payment.upsert({
      where: { orderId: order.id },
      update: {
        gatewayType: "RAZORPAY",
        status: isPaid ? "PAID" : "FAILED",
        providerPaymentId: paymentId,
      },
      create: {
        orderId: order.id,
        gatewayType: "RAZORPAY",
        amount: order.total,
        status: isPaid ? "PAID" : "FAILED",
        providerPaymentId: paymentId,
      },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: isPaid ? "PAID" : "FAILED",
      },
    });

    res.json({ success: true });
  }
);

router.post(
  "/webhook/billdesk",
  async (req: Request, res: Response) => {
    const { orderId, paymentId, status } = req.body as {
      orderId?: number;
      paymentId?: string;
      status?: string;
    };

    if (!Number.isFinite(Number(orderId))) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }

    const order = await prisma.order.findUnique({
      where: { id: Number(orderId) },
    });

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const normalizedStatus = status ? status.toLowerCase() : "";

    const isPaid =
      normalizedStatus === "success" || normalizedStatus === "paid";

    await prisma.payment.upsert({
      where: { orderId: order.id },
      update: {
        gatewayType: "BILLDESK",
        status: isPaid ? "PAID" : "FAILED",
        providerPaymentId: paymentId,
      },
      create: {
        orderId: order.id,
        gatewayType: "BILLDESK",
        amount: order.total,
        status: isPaid ? "PAID" : "FAILED",
        providerPaymentId: paymentId,
      },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: isPaid ? "PAID" : "FAILED",
      },
    });

    res.json({ success: true });
  }
);

export default router;
