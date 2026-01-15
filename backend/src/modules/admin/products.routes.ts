import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

const uploadRoot = path.join(__dirname, "../../../uploads");
const uploadDir = path.join(uploadRoot, "products");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || "";
    cb(null, `product-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    files: 3,
    fileSize: 5 * 1024 * 1024,
  },
});

router.use(authMiddleware, requireRole("ADMIN"));

router.post(
  "/images/upload",
  upload.array("images", 3),
  async (req: AuthenticatedRequest, res: Response) => {
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) {
      res.status(400).json({ error: "No images uploaded" });
      return;
    }

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const urls = files.map((file) => {
      const relativePath = `/uploads/products/${path.basename(file.filename)}`;
      return `${baseUrl}${relativePath}`;
    });

    res.json({ urls });
  }
);

router.get("/", async (req: AuthenticatedRequest, res: Response) => {
  const { status, categoryId, foamType, search } = req.query;

  const where: any = {};

  if (typeof status === "string" && status.trim()) {
    where.status = status.toUpperCase();
  }

  if (typeof categoryId === "string") {
    const id = Number(categoryId);
    if (Number.isFinite(id)) {
      where.categoryId = id;
    }
  }

  if (typeof foamType === "string" && foamType.trim()) {
    where.foamType = foamType.toUpperCase();
  }

  if (typeof search === "string" && search.trim()) {
    const q = search;
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { sku: { contains: q, mode: "insensitive" } },
    ];
  }

  const items = await prisma.product.findMany({
    where,
    include: { category: true, images: true },
    orderBy: { createdAt: "desc" },
  });

  res.json({ items });
});

router.get("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true, images: true },
  });

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(product);
});

router.post("/", async (req: AuthenticatedRequest, res: Response) => {
  const {
    name,
    description,
    price,
    purchasePrice,
    discountPercent,
    sku,
    stockQuantity,
    length,
    width,
    thickness,
    foamType,
    density,
    status,
    categoryId,
    images,
  } = req.body as {
    name?: string;
    description?: string;
    price?: number;
    purchasePrice?: number;
    discountPercent?: number;
    sku?: string;
    stockQuantity?: number;
    length?: number;
    width?: number;
    thickness?: number;
    foamType?: string;
    density?: number;
    status?: string;
    categoryId?: number;
    images?: { url?: string; sortOrder?: number }[];
  };

  if (
    !name ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    !sku ||
    !foamType ||
    !categoryId
  ) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const createData: any = {
    name,
    description: description || null,
    price,
    discountPercent: typeof discountPercent === "number" ? discountPercent : null,
    sku,
    stockQuantity: typeof stockQuantity === "number" ? stockQuantity : 0,
    length: typeof length === "number" ? length : null,
    width: typeof width === "number" ? width : null,
    thickness: typeof thickness === "number" ? thickness : null,
    foamType: foamType.toUpperCase(),
    density: typeof density === "number" ? density : null,
    status: (status || "ACTIVE").toUpperCase(),
    categoryId,
  };
  if (typeof purchasePrice === "number" && Number.isFinite(purchasePrice)) {
    createData.purchasePrice = purchasePrice;
  }
  if (images && images.length > 0) {
    createData.images = {
      create: images
        .filter((img) => typeof img.url === "string" && img.url.trim())
        .map((img, index) => ({
          url: String(img.url),
          sortOrder: typeof img.sortOrder === "number" ? img.sortOrder : index,
        })),
    };
  }
  const product = await prisma.product.create({
    data: createData,
    include: { category: true, images: true },
  });

  res.status(201).json(product);
});

router.patch("/:id", async (req: AuthenticatedRequest, res: Response) => {
  console.log(`PATCH /api/admin/products/${req.params.id} Body:`, JSON.stringify(req.body, null, 2));

  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  const {
    name,
    description,
    price,
    purchasePrice,
    discountPercent,
    sku,
    stockQuantity,
    length,
    width,
    thickness,
    foamType,
    density,
    status,
    categoryId,
    images,
  } = req.body as {
    name?: string;
    description?: string;
    price?: number;
    purchasePrice?: number;
    discountPercent?: number;
    sku?: string;
    stockQuantity?: number;
    length?: number;
    width?: number;
    thickness?: number;
    foamType?: string;
    density?: number;
    status?: string;
    categoryId?: number;
    images?: { url?: string; sortOrder?: number }[] | null;
  };

  const data: any = {};

  if (typeof name === "string") {
    data.name = name;
  }
  if (typeof description === "string") {
    data.description = description;
  }
  if (typeof price === "number" && Number.isFinite(price)) {
    data.price = price;
  }

  // Handle purchasePrice update
  if (purchasePrice !== undefined) {
    if (purchasePrice === null) {
      data.purchasePrice = null;
    } else {
      const pp = Number(purchasePrice);
      if (Number.isFinite(pp)) {
        data.purchasePrice = pp;
      }
    }
  }

  if (typeof discountPercent === "number") {
    data.discountPercent = discountPercent;
  }
  if (typeof sku === "string") {
    data.sku = sku;
  }
  if (typeof stockQuantity === "number") {
    data.stockQuantity = stockQuantity;
  }
  if (typeof length === "number") {
    data.length = length;
  }
  if (typeof width === "number") {
    data.width = width;
  }
  if (typeof thickness === "number") {
    data.thickness = thickness;
  }
  if (typeof foamType === "string") {
    data.foamType = foamType.toUpperCase();
  }
  if (typeof density === "number") {
    data.density = density;
  }
  if (typeof status === "string") {
    data.status = status.toUpperCase();
  }
  if (typeof categoryId === "number") {
    data.categoryId = categoryId;
  }

  let product;
  try {
    product = await prisma.product.update({
      where: { id },
      data,
      include: { category: true, images: true },
    });
  } catch (e: any) {
    if (e.code === "P2002") {
      res.status(400).json({ error: "Product with this SKU already exists" });
    } else {
      console.error(e);
      res.status(500).json({ error: "Failed to update product" });
    }
    return;
  }

  if (Array.isArray(images)) {
    await prisma.productImage.deleteMany({ where: { productId: id } });
    if (images.length > 0) {
      await prisma.productImage.createMany({
        data: images
          .filter((img) => typeof img.url === "string" && img.url.trim())
          .map((img, index) => ({
            productId: id,
            url: String(img.url),
            sortOrder:
              typeof img.sortOrder === "number" ? img.sortOrder : index,
          })),
      });
    }
  }

  const updated = await prisma.product.findUnique({
    where: { id },
    include: { category: true, images: true },
  });

  res.json(updated);
});

router.delete("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  try {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      await prisma.product.delete({ where: { id } });
    } catch {
      res.status(400).json({
        error:
          "Cannot delete product because it has related orders. Please mark it as INACTIVE instead.",
      });
      return;
    }

  res.status(204).send();
});

export default router;
