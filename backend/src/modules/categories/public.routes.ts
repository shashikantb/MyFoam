import { Router, Response } from "express";
import prisma from "../../lib/prisma";

const router = Router();

router.get("/", async (_req, res: Response) => {
  const categories = await prisma.category.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
  });

  res.json({ items: categories });
});

export default router;

