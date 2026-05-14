import { Router } from "express";
import { db } from "@workspace/db";
import { appointmentsTable, servicesTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middlewares/auth";

const router = Router();

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

async function formatAppointment(a: typeof appointmentsTable.$inferSelect) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, a.userId)).limit(1);
  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, a.serviceId)).limit(1);

  return {
    id: a.id,
    userId: a.userId,
    serviceId: a.serviceId,
    ownerId: a.ownerId,
    date: a.date,
    time: a.time,
    status: a.status,
    paymentMethod: a.paymentMethod,
    paymentStatus: a.paymentStatus,
    notes: a.notes,
    createdAt: a.createdAt.toISOString(),
    user: user
      ? {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          createdAt: user.createdAt.toISOString(),
        }
      : null,
    service: service
      ? {
          id: service.id,
          name: service.name,
          description: service.description,
          price: service.price,
          duration: service.duration,
          category: service.category,
          ownerId: service.ownerId,
          createdAt: service.createdAt.toISOString(),
        }
      : null,
  };
}

router.get("/appointments", authMiddleware, async (req: AuthRequest, res) => {
  try {
    let rows;
    if (req.userRole === "owner") {
      rows = await db.select().from(appointmentsTable).where(eq(appointmentsTable.ownerId, req.userId!)).orderBy(appointmentsTable.createdAt);
    } else {
      rows = await db.select().from(appointmentsTable).where(eq(appointmentsTable.userId, req.userId!)).orderBy(appointmentsTable.createdAt);
    }

    const formatted = await Promise.all(rows.map(formatAppointment));
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Get appointments error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/appointments", authMiddleware, async (req: AuthRequest, res) => {
  if (req.userRole !== "user") {
    res.status(403).json({ error: "Only customers can book appointments" });
    return;
  }

  const { serviceId, date, time, notes } = req.body as {
    serviceId: string;
    date: string;
    time: string;
    notes?: string;
  };

  if (!serviceId || !date || !time) {
    res.status(400).json({ error: "serviceId, date, and time are required" });
    return;
  }

  try {
    const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, serviceId)).limit(1);
    if (!service) {
      res.status(400).json({ error: "Service not found" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);

    const [appointment] = await db.insert(appointmentsTable).values({
      id: generateId(),
      userId: req.userId!,
      serviceId,
      ownerId: service.ownerId,
      date,
      time,
      status: "pending",
      paymentMethod: "pending",
      paymentStatus: "unpaid",
      notes: notes || null,
    }).returning();

    await db.insert(notificationsTable).values({
      id: generateId(),
      ownerId: service.ownerId,
      message: `New booking: ${user?.name || "A customer"} booked ${service.name} on ${date} at ${time}`,
      appointmentId: appointment.id,
      read: false,
    });

    const formatted = await formatAppointment(appointment);
    res.status(201).json(formatted);
  } catch (err) {
    req.log.error({ err }, "Create appointment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/appointments/:id/cancel", authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;

  try {
    const [appointment] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id)).limit(1);
    if (!appointment) {
      res.status(404).json({ error: "Appointment not found" });
      return;
    }

    const canCancel =
      (req.userRole === "user" && appointment.userId === req.userId) ||
      (req.userRole === "owner" && appointment.ownerId === req.userId);

    if (!canCancel) {
      res.status(403).json({ error: "You cannot cancel this appointment" });
      return;
    }

    const [updated] = await db.update(appointmentsTable).set({ status: "cancelled" }).where(eq(appointmentsTable.id, id)).returning();

    if (req.userRole === "user") {
      const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, appointment.serviceId)).limit(1);
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
      await db.insert(notificationsTable).values({
        id: generateId(),
        ownerId: appointment.ownerId,
        message: `Cancellation: ${user?.name || "A customer"} cancelled ${service?.name || "appointment"} on ${appointment.date} at ${appointment.time}`,
        appointmentId: appointment.id,
        read: false,
      });
    }

    const formatted = await formatAppointment(updated);
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Cancel appointment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/appointments/:id/complete", authMiddleware, async (req: AuthRequest, res) => {
  if (req.userRole !== "owner") {
    res.status(403).json({ error: "Only owners can complete appointments" });
    return;
  }

  const { id } = req.params;

  try {
    const [appointment] = await db.select().from(appointmentsTable).where(and(eq(appointmentsTable.id, id), eq(appointmentsTable.ownerId, req.userId!))).limit(1);
    if (!appointment) {
      res.status(404).json({ error: "Appointment not found" });
      return;
    }

    const [updated] = await db.update(appointmentsTable).set({ status: "completed" }).where(eq(appointmentsTable.id, id)).returning();
    const formatted = await formatAppointment(updated);
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Complete appointment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/appointments/:id/payment", authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { paymentMethod } = req.body as { paymentMethod: "app" | "cash" };

  if (!["app", "cash"].includes(paymentMethod)) {
    res.status(400).json({ error: "paymentMethod must be app or cash" });
    return;
  }

  try {
    const [appointment] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id)).limit(1);
    if (!appointment) {
      res.status(404).json({ error: "Appointment not found" });
      return;
    }

    const canPay =
      (req.userRole === "user" && appointment.userId === req.userId) ||
      (req.userRole === "owner" && appointment.ownerId === req.userId);

    if (!canPay) {
      res.status(403).json({ error: "You cannot update payment for this appointment" });
      return;
    }

    const [updated] = await db.update(appointmentsTable)
      .set({ paymentMethod, paymentStatus: "paid" })
      .where(eq(appointmentsTable.id, id))
      .returning();

    const formatted = await formatAppointment(updated);
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Update payment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
