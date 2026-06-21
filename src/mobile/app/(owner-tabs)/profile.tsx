import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGetAppointments, useGetServices } from "@workspace/api-client-react";

export default function OwnerProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { data: appointments } = useGetAppointments();
  const { data: services } = useGetServices();

  const totalBookings = (appointments ?? []).length;
  const totalServices = (services ?? []).length;
  const revenue = (appointments ?? []).filter((a) => a.paymentStatus === "paid").reduce((s, a) => s + (a.service?.price ?? 0), 0);

  function handleLogout() {
    Alert.alert("Sign out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: logout },
    ]);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad + 16 }]}>
      <Text style={[styles.title, { color: colors.foreground }]}>Profile</Text>

      <View style={[styles.avatarWrap, { backgroundColor: colors.secondary }]}>
        <Text style={[styles.avatarInitial, { color: colors.primary }]}>
          {user?.name?.charAt(0).toUpperCase() ?? "?"}
        </Text>
      </View>

      <Text style={[styles.name, { color: colors.foreground }]}>{user?.name}</Text>
      <Text style={[styles.role, { color: colors.primary }]}>Salon Owner</Text>

      <View style={styles.statsRow}>
        {[
          { label: "Services", value: totalServices },
          { label: "Bookings", value: totalBookings },
          { label: "Revenue", value: `$${revenue.toFixed(0)}` },
        ].map((s) => (
          <View key={s.label} style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.row}>
          <Feather name="mail" size={16} color={colors.primary} />
          <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Email</Text>
          <Text style={[styles.rowValue, { color: colors.foreground }]} numberOfLines={1}>{user?.email}</Text>
        </View>
        {user?.phone && (
          <>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.row}>
              <Feather name="phone" size={16} color={colors.primary} />
              <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Phone</Text>
              <Text style={[styles.rowValue, { color: colors.foreground }]}>{user.phone}</Text>
            </View>
          </>
        )}
      </View>

      <TouchableOpacity style={[styles.logoutBtn, { borderColor: colors.destructive }]} onPress={handleLogout} activeOpacity={0.8}>
        <Feather name="log-out" size={16} color={colors.destructive} />
        <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, alignItems: "center" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", alignSelf: "flex-start", marginBottom: 24 },
  avatarWrap: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarInitial: { fontSize: 32, fontFamily: "Inter_700Bold" },
  name: { fontSize: 20, fontFamily: "Inter_700Bold" },
  role: { fontSize: 14, fontFamily: "Inter_500Medium", marginBottom: 20 },
  statsRow: { flexDirection: "row", gap: 10, width: "100%", marginBottom: 20 },
  statBox: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 14, alignItems: "center", gap: 2 },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  card: { width: "100%", borderRadius: 14, borderWidth: 1, padding: 16, gap: 12, marginBottom: 32 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowLabel: { fontSize: 14, fontFamily: "Inter_500Medium", width: 56 },
  rowValue: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "right" },
  divider: { height: 1 },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5 },
  logoutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
