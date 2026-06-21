import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

interface Appointment {
  id: string;
  date: string;
  time: string;
  status: string;
  paymentMethod?: string | null;
  paymentStatus: string;
  notes?: string | null;
  user?: { name: string; email: string; phone?: string | null } | null;
  service?: { name: string; price: number; duration: number } | null;
}

interface Props {
  appointment: Appointment;
  isOwner?: boolean;
  onCancel?: () => void;
  onComplete?: () => void;
  onPay?: () => void;
}

const STATUS_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  pending: { label: "Pending", icon: "clock", color: "#D97706" },
  confirmed: { label: "Confirmed", icon: "check-circle", color: "#2563EB" },
  completed: { label: "Completed", icon: "check-circle", color: "#16A34A" },
  cancelled: { label: "Cancelled", icon: "x-circle", color: "#DC2626" },
};

export function AppointmentCard({ appointment, isOwner, onCancel, onComplete, onPay }: Props) {
  const colors = useColors();
  const statusInfo = STATUS_CONFIG[appointment.status] ?? STATUS_CONFIG.pending;

  const canCancel = appointment.status === "pending" || appointment.status === "confirmed";
  const canComplete = isOwner && appointment.status !== "completed" && appointment.status !== "cancelled";
  const needsPayment = appointment.status === "completed" && appointment.paymentStatus === "unpaid" && !isOwner;

  function formatDate(dateStr: string): string {
    try {
      const d = new Date(dateStr + "T00:00:00");
      return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    } catch {
      return dateStr;
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={styles.dateBlock}>
          <Feather name="calendar" size={14} color={colors.primary} />
          <Text style={[styles.date, { color: colors.foreground }]}>{formatDate(appointment.date)}</Text>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>{appointment.time}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + "18" }]}>
          <Feather name={statusInfo.icon as "clock"} size={12} color={statusInfo.color} />
          <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {appointment.service && (
        <View style={styles.serviceRow}>
          <Text style={[styles.serviceName, { color: colors.foreground }]}>{appointment.service.name}</Text>
          <Text style={[styles.servicePrice, { color: colors.primary }]}>${appointment.service.price.toFixed(2)}</Text>
        </View>
      )}

      {isOwner && appointment.user && (
        <View style={styles.customerRow}>
          <Feather name="user" size={13} color={colors.mutedForeground} />
          <Text style={[styles.customerName, { color: colors.mutedForeground }]}>{appointment.user.name}</Text>
          {appointment.user.phone && (
            <Text style={[styles.customerPhone, { color: colors.mutedForeground }]}>· {appointment.user.phone}</Text>
          )}
        </View>
      )}

      {appointment.notes && (
        <Text style={[styles.notes, { color: colors.mutedForeground }]} numberOfLines={2}>
          {appointment.notes}
        </Text>
      )}

      {appointment.paymentStatus === "paid" && appointment.paymentMethod && appointment.paymentMethod !== "pending" && (
        <View style={[styles.paidBadge, { backgroundColor: colors.success + "18" }]}>
          <Feather name="credit-card" size={12} color={colors.success} />
          <Text style={[styles.paidText, { color: colors.success }]}>
            Paid via {appointment.paymentMethod === "app" ? "App" : "Cash"}
          </Text>
        </View>
      )}

      {(canCancel || canComplete || needsPayment) && (
        <View style={styles.actions}>
          {needsPayment && (
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.primary }]}
              onPress={onPay}
              activeOpacity={0.8}
            >
              <Feather name="credit-card" size={14} color="#fff" />
              <Text style={styles.btnText}>Pay Now</Text>
            </TouchableOpacity>
          )}
          {canComplete && (
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.success }]}
              onPress={onComplete}
              activeOpacity={0.8}
            >
              <Feather name="check" size={14} color="#fff" />
              <Text style={styles.btnText}>Done</Text>
            </TouchableOpacity>
          )}
          {canCancel && (
            <TouchableOpacity
              style={[styles.btnOutline, { borderColor: colors.destructive }]}
              onPress={onCancel}
              activeOpacity={0.8}
            >
              <Text style={[styles.btnOutlineText, { color: colors.destructive }]}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  date: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  time: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  divider: {
    height: 1,
  },
  serviceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  serviceName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  servicePrice: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  customerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  customerName: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  customerPhone: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  notes: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    fontStyle: "italic",
  },
  paidBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  paidText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  btnText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  btnOutline: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  btnOutlineText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
});
