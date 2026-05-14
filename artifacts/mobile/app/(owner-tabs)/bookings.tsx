import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { useColors } from "@/hooks/useColors";
import { AppointmentCard } from "@/components/AppointmentCard";
import { useGetAppointments, useCancelAppointment, useCompleteAppointment, getGetAppointmentsQueryKey } from "@workspace/api-client-react";

const FILTERS = ["All", "Pending", "Confirmed", "Completed", "Cancelled"];

export default function OwnerBookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const { data: appointments, isLoading, isError, refetch } = useGetAppointments();
  const cancelMutation = useCancelAppointment();
  const completeMutation = useCompleteAppointment();

  const [filter, setFilter] = useState("All");

  const filtered = (appointments ?? []).filter((a) => filter === "All" || a.status.toLowerCase() === filter.toLowerCase());
  const sorted = [...filtered].sort((a, b) => {
    if (a.date !== b.date) return a.date > b.date ? 1 : -1;
    return a.time > b.time ? 1 : -1;
  });

  async function handleCancel(id: string) {
    Alert.alert("Cancel Appointment", "Cancel this booking?", [
      { text: "Keep", style: "cancel" },
      {
        text: "Cancel",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelMutation.mutateAsync({ id });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await qc.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
          } catch {
            Alert.alert("Error", "Could not cancel appointment.");
          }
        },
      },
    ]);
  }

  async function handleComplete(id: string) {
    Alert.alert("Mark Complete", "Mark this appointment as done?", [
      { text: "Not yet", style: "cancel" },
      {
        text: "Mark Complete",
        onPress: async () => {
          try {
            await completeMutation.mutateAsync({ id });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await qc.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
          } catch {
            Alert.alert("Error", "Could not update appointment.");
          }
        },
      },
    ]);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>All Bookings</Text>
        {appointments && (
          <View style={[styles.countBadge, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.countText, { color: colors.primary }]}>{appointments.length}</Text>
          </View>
        )}
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={FILTERS}
        keyExtractor={(f) => f}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filterChip, { backgroundColor: item === filter ? colors.primary : colors.secondary }]}
            onPress={() => setFilter(item)}
            activeOpacity={0.8}
          >
            <Text style={[styles.filterText, { color: item === filter ? "#fff" : colors.mutedForeground }]}>{item}</Text>
          </TouchableOpacity>
        )}
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Feather name="wifi-off" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Could not load bookings</Text>
          <TouchableOpacity style={[styles.retryBtn, { backgroundColor: colors.primary }]} onPress={() => refetch()}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : sorted.length === 0 ? (
        <View style={styles.center}>
          <Feather name="calendar" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No bookings yet</Text>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(a) => a.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} tintColor={colors.primary} />}
          scrollEnabled={!!sorted.length}
          renderItem={({ item }) => (
            <AppointmentCard
              appointment={item}
              isOwner
              onCancel={() => handleCancel(item.id)}
              onComplete={() => handleComplete(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 4, flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  countText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  filterList: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold" },
});
