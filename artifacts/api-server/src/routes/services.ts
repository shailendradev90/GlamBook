import { Router } from "express";
import { db } from "@workspace/db";
import { servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middlewares/auth";

const router = Router();

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

function formatService(s: typeof servicesTable.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    price: s.price,
    duration: s.duration,
    category: s.category,
    ownerId: s.ownerId,
    createdAt: s.createdAt.toISOString(),
  };
}

router.get("/services", async (req, res) => {
  try {
    const services = await db.select().from(servicesTable).orderBy(servicesTable.createdAt);
    res.json(services.map(formatService));
  } catch (err) {
    req.log.error({ err }, "Get services error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/services", authMiddleware, async (req: AuthRequest, res) => {
  if (req.userRole !== "owner") {
    res.status(403).json({ error: "Only salon owners can create services" });
    return;
  }

  const { name, description, price, duration, category } = req.body as {
    name: string;
    description?: string;
    price: number;
    duration: number;
    category?: string;
  };

  if (!name || price === undefined || !duration) {
    res.status(400).json({ error: "Name, price, and duration are required" });
    return;
  }

  try {
    const [service] = await db.insert(servicesTable).values({
      id: generateId(),
      name,
      description: description || null,
      price,
      duration,
      category: category || null,
      ownerId: req.userId!,
    }).returning();

    res.status(201).json(formatService(service));
  } catch (err) {
    req.log.error({ err }, "Create service error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/services/:id", authMiddleware, async (req: AuthRequest, res) => {
  if (req.userRole !== "owner") {
    res.status(403).json({ error: "Only salon owners can update services" });
    return;
  }

  const { id } = req.params;
  const { name, description, price, duration, category } = req.body as {
    name?: string;
    description?: string;
    price?: number;
    duration?: number;
    category?: string;
  };

  try {
    const [existing] = await db.select().from(servicesTable).where(eq(servicesTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Service not found" });
      return;
    }

    if (existing.ownerId !== req.userId) {
      res.status(403).json({ error: "You can only update your own services" });
      return;
    }

    const [updated] = await db.update(servicesTable).set({
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price }),
      ...(duration !== undefined && { duration }),
      ...(category !== undefined && { category }),
    }).where(eq(servicesTable.id, id)).returning();

    res.json(formatService(updated));
  } catch (err) {
    req.log.error({ err }, "Update service error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/services/:id", authMiddleware, async (req: AuthRequest, res) => {
  if (req.userRole !== "owner") {
    res.status(403).json({ error: "Only salon owners can delete services" });
    return;
  }

  const { id } = req.params;

  try {
    const [existing] = await db.select().from(servicesTable).where(eq(servicesTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Service not found" });
      return;
    }

    if (existing.ownerId !== req.userId) {
      res.status(403).json({ error: "You can only delete your own services" });
      return;
    }

    await db.delete(servicesTable).where(eq(servicesTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete service error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
