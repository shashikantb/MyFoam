import express, { json, Request, Response } from "express";
import path from "path";
import { registerRoutes } from "./routes/index";
import {
  corsMiddleware,
  rateLimitMiddleware,
} from "./middleware/security";

export function createApp() {
  const app = express();

  app.use(
    json({
      limit: "1mb",
    })
  );
  app.use(corsMiddleware);
  app.use(rateLimitMiddleware);

  app.use(
    "/uploads",
    express.static(path.join(__dirname, "../uploads"))
  );

  app.get("/health", (req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  registerRoutes(app);

  return app;
}
