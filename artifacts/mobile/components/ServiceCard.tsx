import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

interface Service {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  duration: number;
  category?: string | null;
}

interface Props {
  service: Service;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

export function ServiceCard({ service, onPress, onEdit, onDelete, showActions }: Props) {
  const colors = useColors();

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <View style={[styles.iconCircle, { backgroundColor: colors.secondary }]}>
            <Feather name="scissors" size={18} color={colors.primary} />
          </View>
        </View>
        <View style={styles.info}>
          {service.category && (
            <Text style={[styles.category, { color: colors.mutedForeground }]}>
              {service.category}
            </Text>
          )}
          <Text style={[styles.name, { color: colors.foreground }]}>{service.name}</Text>
          {service.description && (
            <Text style={[styles.description, { color: colors.mutedForeground }]} numberOfLines={2}>
              {service.description}
            </Text>
          )}
          <View style={styles.meta}>
            <View style={[styles.pill, { backgroundColor: colors.secondary }]}>
              <Feather name="clock" size={11} color={colors.mutedForeground} />
              <Text style={[styles.pillText, { color: colors.mutedForeground }]}>{service.duration} min</Text>
            </View>
            <Text style={[styles.price, { color: colors.primary }]}>${service.price.toFixed(2)}</Text>
          </View>
        </View>
        {showActions && (
          <View style={styles.actions}>
            <TouchableOpacity onPress={onEdit} style={styles.actionBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name="edit-2" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDelete} style={styles.actionBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name="trash-2" size={16} color={colors.destructive} />
            </TouchableOpacity>
          </View>
        )}
        {onPress && !showActions && (
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  iconWrap: {
    paddingTop: 2,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    gap: 4,
  },
  category: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  description: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  pillText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  price: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  actionBtn: {
    padding: 4,
  },
});
