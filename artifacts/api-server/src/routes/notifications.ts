import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middlewares/auth";

const router = Router();

router.get("/notifications", authMiddleware, async (req: AuthRequest, res) => {
  if (req.userRole !== "owner") {
    res.status(403).json({ error: "Only salon owners can view notifications" });
    return;
  }

  try {
    const notifications = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.ownerId, req.userId!))
      .orderBy(notificationsTable.createdAt);

    res.json(
      notifications.map((n) => ({
        id: n.id,
        ownerId: n.ownerId,
        message: n.message,
        appointmentId: n.appointmentId,
        read: n.read,
        createdAt: n.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Get notifications error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/notifications/:id/read", authMiddleware, async (req: AuthRequest, res) => {
  if (req.userRole !== "owner") {
    res.status(403).json({ error: "Only salon owners can update notifications" });
    return;
  }

  const { id } = req.params;

  try {
    const [notification] = await db
      .select()
      .from(notificationsTable)
      .where(and(eq(notificationsTable.id, id), eq(notificationsTable.ownerId, req.userId!)))
      .limit(1);

    if (!notification) {
      res.status(404).json({ error: "Notification not found" });
      return;
    }

    const [updated] = await db
      .update(notificationsTable)
      .set({ read: true })
      .where(eq(notificationsTable.id, id))
      .returning();

    res.json({
      id: updated.id,
      ownerId: updated.ownerId,
      message: updated.message,
      appointmentId: updated.appointmentId,
      read: updated.read,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Mark notification read error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
