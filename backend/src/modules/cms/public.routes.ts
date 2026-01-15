import { Router, Response } from "express";
import prisma from "../../lib/prisma";

const router = Router();

router.get("/banners", async (_req, res: Response) => {
  const items = await prisma.banner.findMany({
    where: { isActive: true },
    orderBy: { position: "asc" },
  });

  res.json({ items });
});

router.get("/pages/:slug", async (req, res: Response) => {
  const slug = req.params.slug;

  const page = await prisma.page.findFirst({
    where: { slug, isPublished: true },
  });

  if (!page) {
    res.status(404).json({ error: "Page not found" });
    return;
  }

  res.json(page);
});

export default router;

