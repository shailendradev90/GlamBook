import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { useColors } from "@/hooks/useColors";
import { useGetAppointments, useUpdatePayment, getGetAppointmentsQueryKey } from "@workspace/api-client-react";

export default function PaymentScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: appointments } = useGetAppointments();
  const payMutation = useUpdatePayment();
  const [selected, setSelected] = useState<"app" | "cash" | null>(null);

  const appointment = (appointments ?? []).find((a) => a.id === appointmentId);
  const service = appointment?.service;

  async function handlePay() {
    if (!selected) {
      Alert.alert("Select payment", "Please choose a payment method.");
      return;
    }
    try {
      await payMutation.mutateAsync({ id: appointmentId!, data: { paymentMethod: selected } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await qc.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
      Alert.alert("Payment recorded!", `Payment via ${selected === "app" ? "App" : "Cash"} has been recorded.`, [
        { text: "Done", onPress: () => router.replace("/(user-tabs)/bookings") },
      ]);
    } catch {
      Alert.alert("Error", "Could not process payment.");
    }
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: insets.bottom + 24 }]}
    >
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Feather name="arrow-left" size={22} color={colors.foreground} />
      </TouchableOpacity>

      <Text style={[styles.title, { color: colors.foreground }]}>Payment</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Choose how you'd like to pay</Text>

      {service && (
        <View style={[styles.summary, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Service</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>{service.name}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Date</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>{appointment?.date} at {appointment?.time}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryRow}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>Total</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>${service.price.toFixed(2)}</Text>
          </View>
        </View>
      )}

      <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Payment Method</Text>

      <TouchableOpacity
        style={[styles.methodCard, { backgroundColor: colors.card, borderColor: selected === "app" ? colors.primary : colors.border }]}
        onPress={() => setSelected("app")}
        activeOpacity={0.8}
      >
        <View style={[styles.methodIcon, { backgroundColor: selected === "app" ? colors.primary : colors.secondary }]}>
          <Feather name="smartphone" size={22} color={selected === "app" ? "#fff" : colors.primary} />
        </View>
        <View style={styles.methodInfo}>
          <Text style={[styles.methodName, { color: colors.foreground }]}>Pay via App</Text>
          <Text style={[styles.methodDesc, { color: colors.mutedForeground }]}>Pay securely through GlamBook</Text>
        </View>
        <View style={[styles.radio, { borderColor: selected === "app" ? colors.primary : colors.border }]}>
          {selected === "app" && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.methodCard, { backgroundColor: colors.card, borderColor: selected === "cash" ? colors.primary : colors.border }]}
        onPress={() => setSelected("cash")}
        activeOpacity={0.8}
      >
        <View style={[styles.methodIcon, { backgroundColor: selected === "cash" ? colors.primary : colors.secondary }]}>
          <Feather name="dollar-sign" size={22} color={selected === "cash" ? "#fff" : colors.primary} />
        </View>
        <View style={styles.methodInfo}>
          <Text style={[styles.methodName, { color: colors.foreground }]}>Pay with Cash</Text>
          <Text style={[styles.methodDesc, { color: colors.mutedForeground }]}>Pay in person at the salon</Text>
        </View>
        <View style={[styles.radio, { borderColor: selected === "cash" ? colors.primary : colors.border }]}>
          {selected === "cash" && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.payBtn, { backgroundColor: colors.primary, opacity: !selected || payMutation.isPending ? 0.5 : 1 }]}
        onPress={handlePay}
        disabled={!selected || payMutation.isPending}
        activeOpacity={0.85}
      >
        <Feather name="check-circle" size={18} color="#fff" />
        <Text style={styles.payBtnText}>{payMutation.isPending ? "Processing…" : "Confirm Payment"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  backBtn: { marginBottom: 4 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: -8 },
  summary: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  summaryValue: { fontSize: 14, fontFamily: "Inter_500Medium", textAlign: "right", flex: 1, marginLeft: 12 },
  totalLabel: { fontSize: 16, fontFamily: "Inter_700Bold" },
  totalValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  divider: { height: 1 },
  sectionLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  methodCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 2,
  },
  methodIcon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  methodInfo: { flex: 1 },
  methodName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  methodDesc: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  payBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 8,
  },
  payBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
