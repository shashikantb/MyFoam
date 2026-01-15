import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("ADMIN"));

router.get("/", async (_req: AuthenticatedRequest, res: Response) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });

  res.json({ items: categories });
});

router.get("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid category id" });
    return;
  }

  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  res.json(category);
});

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

router.post("/", async (req: AuthenticatedRequest, res: Response) => {
  const { name, slug, description, status } = req.body as {
    name?: string;
    slug?: string;
    description?: string;
    status?: string;
  };

  if (!name) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  const finalSlug = slug ? String(slug) : slugify(name);
  const finalStatus = status ? String(status).toUpperCase() : "ACTIVE";

  const category = await prisma.category.create({
    data: {
      name,
      slug: finalSlug,
      description: description || null,
      status: finalStatus as any,
    },
  });

  res.status(201).json(category);
});

router.patch("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid category id" });
    return;
  }

  const { name, slug, description, status } = req.body as {
    name?: string;
    slug?: string;
    description?: string;
    status?: string;
  };

  const data: any = {};
  if (typeof name === "string") {
    data.name = name;
  }
  if (typeof slug === "string") {
    data.slug = slug;
  }
  if (typeof description === "string") {
    data.description = description;
  }
  if (typeof status === "string") {
    data.status = status.toUpperCase();
  }

  const category = await prisma.category.update({
    where: { id },
    data,
  });

  res.json(category);
});

router.delete("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid category id" });
    return;
  }

  await prisma.category.delete({ where: { id } });
  res.status(204).send();
});

export default router;

