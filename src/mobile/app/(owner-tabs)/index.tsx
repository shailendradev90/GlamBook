import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGetAppointments, useGetNotifications, useMarkNotificationRead, getGetNotificationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

function StatCard({ label, value, icon, color }: { label: string; value: number | string; icon: string; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "18" }]}>
        <Feather name={icon as "calendar"} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

export default function OwnerDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: appointments, isLoading: loadingAppts, refetch: refetchAppts } = useGetAppointments();
  const { data: notifications, isLoading: loadingNotifs, refetch: refetchNotifs } = useGetNotifications();
  const markRead = useMarkNotificationRead();

  const appts = appointments ?? [];
  const notifs = notifications ?? [];

  const pending = appts.filter((a) => a.status === "pending").length;
  const confirmed = appts.filter((a) => a.status === "confirmed").length;
  const completed = appts.filter((a) => a.status === "completed").length;
  const totalRevenue = appts.filter((a) => a.paymentStatus === "paid").reduce((s, a) => s + (a.service?.price ?? 0), 0);

  const unreadNotifs = notifs.filter((n) => !n.read);
  const recentNotifs = [...notifs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  const isLoading = loadingAppts || loadingNotifs;

  async function handleReadNotif(id: string) {
    await markRead.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getGetNotificationsQueryKey() });
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: insets.bottom + 100 }]}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => { refetchAppts(); refetchNotifs(); }} tintColor={colors.primary} />}
    >
      <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Good day,</Text>
      <Text style={[styles.name, { color: colors.foreground }]}>{user?.name}</Text>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
      ) : (
        <>
          <View style={styles.statsGrid}>
            <StatCard label="Pending" value={pending} icon="clock" color={colors.warning} />
            <StatCard label="Confirmed" value={confirmed} icon="check-circle" color="#2563EB" />
            <StatCard label="Completed" value={completed} icon="award" color={colors.success} />
            <StatCard label="Revenue" value={`$${totalRevenue.toFixed(0)}`} icon="dollar-sign" color={colors.primary} />
          </View>

          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Notifications</Text>
            {unreadNotifs.length > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text style={styles.badgeText}>{unreadNotifs.length}</Text>
              </View>
            )}
          </View>

          {recentNotifs.length === 0 ? (
            <View style={[styles.emptyNotifs, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="bell" size={24} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No notifications yet</Text>
            </View>
          ) : (
            recentNotifs.map((n) => (
              <TouchableOpacity
                key={n.id}
                style={[styles.notifCard, { backgroundColor: n.read ? colors.card : colors.secondary, borderColor: n.read ? colors.border : colors.primary + "40" }]}
                onPress={() => !n.read && handleReadNotif(n.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.notifDot, { backgroundColor: n.read ? colors.mutedForeground : colors.primary }]} />
                <View style={styles.notifContent}>
                  <Text style={[styles.notifMessage, { color: colors.foreground }]}>{n.message}</Text>
                  <Text style={[styles.notifTime, { color: colors.mutedForeground }]}>
                    {new Date(n.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </Text>
                </View>
                {!n.read && (
                  <TouchableOpacity onPress={() => handleReadNotif(n.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Feather name="check" size={16} color={colors.primary} />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 12 },
  greeting: { fontSize: 14, fontFamily: "Inter_400Regular" },
  name: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 8 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statCard: {
    flex: 1,
    minWidth: "44%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 6,
    alignItems: "flex-start",
  },
  statIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText: { color: "#fff", fontSize: 12, fontFamily: "Inter_700Bold" },
  emptyNotifs: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  notifCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  notifDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  notifContent: { flex: 1 },
  notifMessage: { fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  notifTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 3 },
});
