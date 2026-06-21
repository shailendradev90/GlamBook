import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { useColors } from "@/hooks/useColors";
import { ServiceCard } from "@/components/ServiceCard";
import {
  useGetServices,
  useCreateService,
  useUpdateService,
  useDeleteService,
  getGetServicesQueryKey,
} from "@workspace/api-client-react";

interface ServiceForm {
  name: string;
  description: string;
  price: string;
  duration: string;
  category: string;
}

const EMPTY_FORM: ServiceForm = { name: "", description: "", price: "", duration: "", category: "" };
const CATEGORIES = ["Hair", "Nails", "Skin", "Makeup", "Massage", "Other"];

export default function OwnerServicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const { data: services, isLoading, refetch } = useGetServices();
  const createMutation = useCreateService();
  const updateMutation = useUpdateService();
  const deleteMutation = useDeleteService();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceForm>(EMPTY_FORM);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalVisible(true);
  }

  function openEdit(service: { id: string; name: string; description?: string | null; price: number; duration: number; category?: string | null }) {
    setEditingId(service.id);
    setForm({
      name: service.name,
      description: service.description ?? "",
      price: String(service.price),
      duration: String(service.duration),
      category: service.category ?? "",
    });
    setModalVisible(true);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.price || !form.duration) {
      Alert.alert("Missing fields", "Name, price, and duration are required.");
      return;
    }
    const price = parseFloat(form.price);
    const duration = parseInt(form.duration, 10);
    if (isNaN(price) || isNaN(duration)) {
      Alert.alert("Invalid values", "Price and duration must be numbers.");
      return;
    }
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        price,
        duration,
        category: form.category.trim() || undefined,
      };
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, data: payload });
      } else {
        await createMutation.mutateAsync({ data: payload });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await qc.invalidateQueries({ queryKey: getGetServicesQueryKey() });
      setModalVisible(false);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Could not save service.";
      Alert.alert("Error", msg);
    }
  }

  async function handleDelete(id: string, name: string) {
    Alert.alert("Delete Service", `Delete "${name}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteMutation.mutateAsync({ id });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await qc.invalidateQueries({ queryKey: getGetServicesQueryKey() });
          } catch {
            Alert.alert("Error", "Could not delete service.");
          }
        },
      },
    ]);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const saving = createMutation.isPending || updateMutation.isPending;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>My Services</Text>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={openCreate} activeOpacity={0.85}>
          <Feather name="plus" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (services ?? []).length === 0 ? (
        <View style={styles.center}>
          <Feather name="scissors" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No services yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>Add your first service to start accepting bookings</Text>
          <TouchableOpacity style={[styles.emptyAddBtn, { backgroundColor: colors.primary }]} onPress={openCreate}>
            <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold" }}>Add Service</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={services}
          keyExtractor={(s) => s.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} tintColor={colors.primary} />}
          scrollEnabled={!!(services && services.length > 0)}
          renderItem={({ item }) => (
            <ServiceCard
              service={item}
              showActions
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item.id, item.name)}
            />
          )}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>Cancel</Text>
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>{editingId ? "Edit Service" : "New Service"}</Text>
              <TouchableOpacity onPress={handleSave} disabled={saving}>
                <Text style={[styles.modalSave, { color: saving ? colors.mutedForeground : colors.primary }]}>
                  {saving ? "Saving…" : "Save"}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
              {[
                { label: "Service name *", key: "name" as const, placeholder: "e.g. Haircut & Style" },
                { label: "Price ($) *", key: "price" as const, placeholder: "e.g. 45", keyType: "decimal-pad" as const },
                { label: "Duration (minutes) *", key: "duration" as const, placeholder: "e.g. 60", keyType: "number-pad" as const },
              ].map(({ label, key, placeholder, keyType }) => (
                <View key={key}>
                  <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text>
                  <TextInput
                    style={[styles.fieldInput, { backgroundColor: colors.card, borderColor: colors.input, color: colors.foreground }]}
                    value={form[key]}
                    onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
                    placeholder={placeholder}
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType={keyType}
                  />
                </View>
              ))}

              <View>
                <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Category</Text>
                <View style={styles.catGrid}>
                  {CATEGORIES.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.catChip, { borderColor: form.category === c ? colors.primary : colors.border, backgroundColor: form.category === c ? colors.secondary : colors.card }]}
                      onPress={() => setForm((f) => ({ ...f, category: f.category === c ? "" : c }))}
                    >
                      <Text style={[styles.catChipText, { color: form.category === c ? colors.primary : colors.mutedForeground }]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View>
                <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Description (optional)</Text>
                <TextInput
                  style={[styles.fieldInput, styles.textArea, { backgroundColor: colors.card, borderColor: colors.input, color: colors.foreground }]}
                  value={form.description}
                  onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                  placeholder="Describe this service…"
                  placeholderTextColor={colors.mutedForeground}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  addBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  emptyAddBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10, marginTop: 4 },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalCancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modalTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  modalSave: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  modalContent: { padding: 20, gap: 16, paddingBottom: 60 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  fieldInput: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  textArea: { minHeight: 80 },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5 },
  catChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
