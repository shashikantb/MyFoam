import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRole,
} from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRole("ADMIN"));

router.get(
  "/banners",
  async (_req: AuthenticatedRequest, res: Response) => {
    const items = await prisma.banner.findMany({
      orderBy: { position: "asc" },
    });

    res.json({ items });
  }
);

router.post(
  "/banners",
  async (req: AuthenticatedRequest, res: Response) => {
    const { title, imageUrl, linkUrl, position, isActive } = req.body as {
      title?: string;
      imageUrl?: string;
      linkUrl?: string;
      position?: number;
      isActive?: boolean;
    };

    if (!title || !imageUrl) {
      res.status(400).json({ error: "title and imageUrl are required" });
      return;
    }

    const data: any = {
      title,
      imageUrl,
    };

    if (typeof linkUrl === "string") {
      data.linkUrl = linkUrl;
    }
    if (typeof position === "number") {
      data.position = position;
    }
    if (typeof isActive === "boolean") {
      data.isActive = isActive;
    }

    const banner = await prisma.banner.create({ data });

    res.status(201).json(banner);
  }
);

router.patch(
  "/banners/:id",
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid banner id" });
      return;
    }

    const { title, imageUrl, linkUrl, position, isActive } = req.body as {
      title?: string;
      imageUrl?: string;
      linkUrl?: string | null;
      position?: number;
      isActive?: boolean;
    };

    const data: any = {};

    if (typeof title === "string") {
      data.title = title;
    }
    if (typeof imageUrl === "string") {
      data.imageUrl = imageUrl;
    }
    if (linkUrl === null) {
      data.linkUrl = null;
    } else if (typeof linkUrl === "string") {
      data.linkUrl = linkUrl;
    }
    if (typeof position === "number") {
      data.position = position;
    }
    if (typeof isActive === "boolean") {
      data.isActive = isActive;
    }

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const banner = await prisma.banner.update({
      where: { id },
      data,
    });

    res.json(banner);
  }
);

router.get(
  "/pages",
  async (_req: AuthenticatedRequest, res: Response) => {
    const items = await prisma.page.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json({ items });
  }
);

router.post(
  "/pages",
  async (req: AuthenticatedRequest, res: Response) => {
    const { slug, title, content, isPublished } = req.body as {
      slug?: string;
      title?: string;
      content?: string;
      isPublished?: boolean;
    };

    if (!slug || !title || !content) {
      res
        .status(400)
        .json({ error: "slug, title and content are required" });
      return;
    }

    const data: any = {
      slug,
      title,
      content,
    };

    if (typeof isPublished === "boolean") {
      data.isPublished = isPublished;
    }

    const page = await prisma.page.create({ data });

    res.status(201).json(page);
  }
);

router.patch(
  "/pages/:id",
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid page id" });
      return;
    }

    const { slug, title, content, isPublished } = req.body as {
      slug?: string;
      title?: string;
      content?: string;
      isPublished?: boolean;
    };

    const data: any = {};

    if (typeof slug === "string") {
      data.slug = slug;
    }
    if (typeof title === "string") {
      data.title = title;
    }
    if (typeof content === "string") {
      data.content = content;
    }
    if (typeof isPublished === "boolean") {
      data.isPublished = isPublished;
    }

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const page = await prisma.page.update({
      where: { id },
      data,
    });

    res.json(page);
  }
);

router.get(
  "/notification-templates",
  async (_req: AuthenticatedRequest, res: Response) => {
    const items = await prisma.notificationTemplate.findMany({
      orderBy: { key: "asc" },
    });

    res.json({ items });
  }
);

router.post(
  "/notification-templates",
  async (req: AuthenticatedRequest, res: Response) => {
    const { key, subject, body, channel, isActive } = req.body as {
      key?: string;
      subject?: string;
      body?: string;
      channel?: string;
      isActive?: boolean;
    };

    if (!key || !body || !channel) {
      res
        .status(400)
        .json({ error: "key, body and channel are required" });
      return;
    }

    const data: any = {
      key,
      body,
      channel,
    };

    if (typeof subject === "string") {
      data.subject = subject;
    }
    if (typeof isActive === "boolean") {
      data.isActive = isActive;
    }

    const template = await prisma.notificationTemplate.create({
      data,
    });

    res.status(201).json(template);
  }
);

router.patch(
  "/notification-templates/:id",
  async (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid template id" });
      return;
    }

    const { subject, body, channel, isActive } = req.body as {
      subject?: string;
      body?: string;
      channel?: string;
      isActive?: boolean;
    };

    const data: any = {};

    if (typeof subject === "string") {
      data.subject = subject;
    }
    if (typeof body === "string") {
      data.body = body;
    }
    if (typeof channel === "string") {
      data.channel = channel;
    }
    if (typeof isActive === "boolean") {
      data.isActive = isActive;
    }

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const template = await prisma.notificationTemplate.update({
      where: { id },
      data,
    });

    res.json(template);
  }
);

export default router;

