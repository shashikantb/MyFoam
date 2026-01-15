import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.post(
  "/",
  authMiddleware,
  requireRole("CUSTOMER"),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }

      const { items, shippingAddress, couponCode } = req.body as {
        items?: { productId: number; quantity: number }[];
        shippingAddress?: {
          line1?: string;
          line2?: string;
          city?: string;
          state?: string;
          pincode?: string;
          country?: string;
          phone?: string;
        };
        couponCode?: string;
      };

      if (!items || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: "Items are required" });
        return;
      }

      if (!shippingAddress || !shippingAddress.line1 || !shippingAddress.city || !shippingAddress.state || !shippingAddress.pincode || !shippingAddress.country || !shippingAddress.phone) {
        res.status(400).json({ error: "Shipping address is incomplete" });
        return;
      }

      const productIds = Array.from(
        new Set(items.map((i) => Number(i.productId)))
      ).filter((id) => Number.isFinite(id));

      if (productIds.length === 0) {
        res.status(400).json({ error: "Invalid items" });
        return;
      }

      const products = await prisma.product.findMany({
        where: {
          id: { in: productIds },
          status: "ACTIVE",
        },
      });

      if (products.length !== productIds.length) {
        res.status(400).json({ error: "One or more products are invalid" });
        return;
      }

      let subtotal = 0;
      let discountTotal = 0;

      const lineItems = items.map((item) => {
        const product = products.find((p) => p.id === Number(item.productId));
        const quantity = Number(item.quantity);
        if (!product || !Number.isFinite(quantity) || quantity <= 0) {
          throw new Error("Invalid item");
        }

        const basePrice = product.price;
        const discountPercent = product.discountPercent || 0;
        const lineSubtotal = basePrice * quantity;
        const lineDiscount = (lineSubtotal * discountPercent) / 100;
        const lineTotal = lineSubtotal - lineDiscount;

        subtotal += lineSubtotal;
        discountTotal += lineDiscount;

        return {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          unitPrice: basePrice,
          quantity,
          total: lineTotal,
        };
      });

      let couponCodeValue: string | null = null;
      let couponDiscountValue = 0;

      if (typeof couponCode === "string" && couponCode.trim()) {
        const code = couponCode.trim();
        const now = new Date();
        const coupon = await prisma.coupon.findFirst({
          where: {
            code,
            isActive: true,
            OR: [
              { validFrom: null },
              { validFrom: { lte: now } },
            ],
            AND: [
              { OR: [{ validTo: null }, { validTo: { gte: now } }] },
            ],
          },
        });

        if (!coupon) {
          res.status(400).json({ error: "Invalid or expired coupon" });
          return;
        }

        const baseForCoupon = subtotal - discountTotal;

        if (
          coupon.minOrderTotal &&
          baseForCoupon < coupon.minOrderTotal
        ) {
          res
            .status(400)
            .json({ error: "Order total does not meet coupon minimum" });
          return;
        }

        let couponDiscount = 0;
        if (coupon.discountPercent) {
          couponDiscount +=
            (baseForCoupon * coupon.discountPercent) / 100;
        }
        if (coupon.discountAmount) {
          couponDiscount += coupon.discountAmount;
        }

        if (coupon.maxDiscountAmount && couponDiscount > coupon.maxDiscountAmount) {
          couponDiscount = coupon.maxDiscountAmount;
        }

        if (couponDiscount > baseForCoupon) {
          couponDiscount = baseForCoupon;
        }

        if (couponDiscount > 0) {
          couponCodeValue = code;
          couponDiscountValue = couponDiscount;
          discountTotal += couponDiscount;
        }
      }

      const taxBase = subtotal - discountTotal;
      const purchaseCostTotal = items.reduce((acc, item) => {
        const product = products.find((p) => p.id === Number(item.productId));
        const qty = Number(item.quantity);
        const pp = (product as any)?.purchasePrice ?? 0;
        return acc + (Number.isFinite(qty) ? qty : 0) * pp;
      }, 0);
      const gstConfig = await prisma.gstConfig.findFirst({
        orderBy: { createdAt: "desc" },
      });
      const gstRatePercent = gstConfig?.gstRatePercent ?? 0;
      const rawCommissionPercent = Number(
        (gstConfig as any)?.salesCommissionPercent ?? 0
      );
      const commissionRate = Number.isFinite(rawCommissionPercent)
        ? rawCommissionPercent / 100
        : 0;
      const profitBeforeCommission = taxBase - purchaseCostTotal;
      const profitAfterCommission =
        profitBeforeCommission - commissionRate * profitBeforeCommission;
      const taxableProfit = Math.max(0, profitAfterCommission);
      const gstAmount = (taxableProfit * gstRatePercent) / 100;
      const total = taxBase + gstAmount;

      const shipping = await prisma.address.create({
        data: {
          userId: req.user.id,
          line1: shippingAddress.line1,
          line2: shippingAddress.line2 || "",
          city: shippingAddress.city,
          state: shippingAddress.state,
          pincode: shippingAddress.pincode,
          country: shippingAddress.country,
          phone: shippingAddress.phone,
        },
      });

      const billing = shipping;

      const orderNumber = `ORD-${Date.now()}`;

      const order = await prisma.order.create({
        data: {
          orderNumber,
          customerId: req.user.id,
          shippingAddressId: shipping.id,
          billingAddressId: billing.id,
          status: "PENDING",
          paymentStatus: "PENDING",
          subtotal,
          total,
          discountTotal,
          gstAmount,
          couponCode: couponCodeValue,
          couponDiscount: couponDiscountValue || null,
          items: {
            create: lineItems,
          },
        },
        include: {
          items: true,
        },
      });

      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ error: "Order creation failed" });
    }
  }
);

router.get(
  "/",
  authMiddleware,
  requireRole("CUSTOMER"),
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const orders = await prisma.order.findMany({
      where: { customerId: req.user.id },
      include: {
        items: true,
        invoice: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ items: orders });
  }
);

router.get(
  "/:id",
  authMiddleware,
  requireRole("CUSTOMER"),
  async (req: AuthenticatedRequest, res: Response) => {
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
      customerId: req.user.id,
    },
    include: {
      items: true,
      invoice: true,
      shippingAddress: true,
      billingAddress: true,
    },
  });

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    res.json(order);
  }
);

export default router;
