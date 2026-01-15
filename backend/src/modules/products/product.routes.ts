import { Router, Request, Response } from "express";
import prisma from "../../lib/prisma";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const { categoryId, foamType, search } = req.query;

    const where: any = {
      status: "ACTIVE",
    };

    if (categoryId) {
      where.categoryId = Number(categoryId);
    }

    if (foamType) {
      where.foamType = String(foamType).toUpperCase();
    }

    if (search) {
      const q = String(search);
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const items = await prisma.product.findMany({
      where,
      include: { category: true, images: true },
      orderBy: { createdAt: "desc" },
    });

    res.json({ items });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }

    const item = await prisma.product.findUnique({
      where: { id },
      include: { category: true, images: true },
    });

    if (!item) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    res.json({ item });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch product" });
  }
});

export default router;
