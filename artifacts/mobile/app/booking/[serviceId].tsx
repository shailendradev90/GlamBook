import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { useColors } from "@/hooks/useColors";
import {
  useGetServices,
  useCreateAppointment,
  getGetAppointmentsQueryKey,
} from "@workspace/api-client-react";

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
];

function getNext14Days(): { label: string; value: string }[] {
  const days: { label: string; value: string }[] = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const value = d.toISOString().split("T")[0];
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    days.push({ label, value });
  }
  return days;
}

export default function BookingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: services } = useGetServices();
  const createMutation = useCreateAppointment();

  const service = (services ?? []).find((s) => s.id === serviceId);
  const days = getNext14Days();

  const [selectedDate, setSelectedDate] = useState(days[0].value);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  async function handleBook() {
    if (!selectedTime) {
      Alert.alert("Select a time", "Please choose a time slot.");
      return;
    }
    try {
      await createMutation.mutateAsync({
        data: { serviceId: serviceId!, date: selectedDate, time: selectedTime, notes: notes || undefined },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await qc.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
      Alert.alert("Booked!", "Your appointment has been confirmed.", [
        { text: "View Bookings", onPress: () => router.replace("/(user-tabs)/bookings") },
      ]);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Could not book appointment.";
      Alert.alert("Booking failed", msg);
    }
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: insets.bottom + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Feather name="arrow-left" size={22} color={colors.foreground} />
      </TouchableOpacity>

      <Text style={[styles.title, { color: colors.foreground }]}>Book Appointment</Text>

      {service && (
        <View style={[styles.servicePreview, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.serviceIcon, { backgroundColor: colors.secondary }]}>
            <Feather name="scissors" size={20} color={colors.primary} />
          </View>
          <View style={styles.serviceInfo}>
            <Text style={[styles.serviceName, { color: colors.foreground }]}>{service.name}</Text>
            <Text style={[styles.serviceMeta, { color: colors.mutedForeground }]}>
              {service.duration} min · ${service.price.toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Select Date</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayList}>
        {days.map((d) => (
          <TouchableOpacity
            key={d.value}
            style={[
              styles.dayChip,
              { borderColor: selectedDate === d.value ? colors.primary : colors.border },
              selectedDate === d.value && { backgroundColor: colors.primary },
            ]}
            onPress={() => setSelectedDate(d.value)}
            activeOpacity={0.8}
          >
            <Text style={[styles.dayChipText, { color: selectedDate === d.value ? "#fff" : colors.foreground }]}>
              {d.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Select Time</Text>
      <View style={styles.timeGrid}>
        {TIME_SLOTS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.timeChip,
              { borderColor: selectedTime === t ? colors.primary : colors.border, backgroundColor: selectedTime === t ? colors.primary : colors.card },
            ]}
            onPress={() => setSelectedTime(t)}
            activeOpacity={0.8}
          >
            <Text style={[styles.timeChipText, { color: selectedTime === t ? "#fff" : colors.foreground }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Notes (optional)</Text>
      <TextInput
        style={[styles.notesInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
        value={notes}
        onChangeText={setNotes}
        placeholder="Any special requests…"
        placeholderTextColor={colors.mutedForeground}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      <TouchableOpacity
        style={[styles.bookBtn, { backgroundColor: colors.primary, opacity: createMutation.isPending ? 0.7 : 1 }]}
        onPress={handleBook}
        disabled={createMutation.isPending}
        activeOpacity={0.85}
      >
        <Feather name="check-circle" size={18} color="#fff" />
        <Text style={styles.bookBtnText}>{createMutation.isPending ? "Booking…" : "Confirm Booking"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  backBtn: { marginBottom: 4 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  servicePreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  serviceIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  serviceInfo: { flex: 1 },
  serviceName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  serviceMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  sectionLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dayList: { gap: 8, paddingVertical: 4 },
  dayChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1.5 },
  dayChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  timeChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1.5 },
  timeChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  notesInput: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 80,
  },
  bookBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 15,
  },
  bookBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
