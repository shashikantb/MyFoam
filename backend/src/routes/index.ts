import { Express } from "express";
import authRouter from "../modules/auth/auth.routes";
import productRouter from "../modules/products/product.routes";
import orderRouter from "../modules/orders/order.routes";
import paymentRouter from "../modules/payments/payment.routes";
import adminUsersRouter from "../modules/admin/users.routes";
import adminCategoriesRouter from "../modules/admin/categories.routes";
import adminProductsRouter from "../modules/admin/products.routes";
import publicCategoriesRouter from "../modules/categories/public.routes";
import adminOrdersRouter from "../modules/admin/orders.routes";
import salesOrdersRouter from "../modules/sales/orders.routes";
import customerAddressesRouter from "../modules/customer/addresses.routes";
import marketingRouter from "../modules/marketing/marketing.routes";
import adminGstRouter from "../modules/admin/gst.routes";
import adminCmsRouter from "../modules/admin/cms.routes";
import publicCmsRouter from "../modules/cms/public.routes";
import adminAnalyticsRouter from "../modules/admin/analytics.routes";

export function registerRoutes(app: Express) {
  app.use("/api/auth", authRouter);
  app.use("/api/categories", publicCategoriesRouter);
  app.use("/api/cms", publicCmsRouter);
  app.use("/api/products", productRouter);
  app.use("/api/orders", orderRouter);
  app.use("/api/payments", paymentRouter);
  app.use("/api/addresses", customerAddressesRouter);
  app.use("/api/admin/users", adminUsersRouter);
  app.use("/api/admin/categories", adminCategoriesRouter);
  app.use("/api/admin/products", adminProductsRouter);
  app.use("/api/admin/orders", adminOrdersRouter);
  app.use("/api/admin/gst", adminGstRouter);
  app.use("/api/admin/cms", adminCmsRouter);
  app.use("/api/admin/analytics", adminAnalyticsRouter);
  app.use("/api/sales/orders", salesOrdersRouter);
  app.use("/api/marketing", marketingRouter);
}
