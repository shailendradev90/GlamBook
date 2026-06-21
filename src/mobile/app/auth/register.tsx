import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useRegister } from "@workspace/api-client-react";

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setAuth } = useAuth();
  const registerMutation = useRegister();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"user" | "owner">("user");

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Missing fields", "Please fill in name, email, and password.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Weak password", "Password must be at least 6 characters.");
      return;
    }
    try {
      const result = await registerMutation.mutateAsync({
        data: { name: name.trim(), email: email.trim(), password, phone: phone.trim() || undefined, role },
      });
      const user = result.user as Parameters<typeof setAuth>[1];
      await setAuth(result.token, user);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (user.role === "owner") {
        router.replace("/(owner-tabs)");
      } else {
        router.replace("/(user-tabs)");
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Registration failed.";
      Alert.alert("Error", msg);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>

        <Text style={[styles.title, { color: colors.foreground }]}>Create account</Text>
        <Text style={[styles.desc, { color: colors.mutedForeground }]}>Join GlamBook today</Text>

        <View style={styles.roleRow}>
          {(["user", "owner"] as const).map((r) => (
            <TouchableOpacity
              key={r}
              style={[
                styles.roleBtn,
                { borderColor: role === r ? colors.primary : colors.border },
                role === r && { backgroundColor: colors.secondary },
              ]}
              onPress={() => setRole(r)}
              activeOpacity={0.8}
            >
              <Feather name={r === "user" ? "user" : "home"} size={18} color={role === r ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.roleBtnText, { color: role === r ? colors.primary : colors.mutedForeground }]}>
                {r === "user" ? "I'm a customer" : "I'm a salon owner"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.fields}>
          <View>
            <Text style={[styles.label, { color: colors.foreground }]}>Full name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.input, color: colors.foreground }]}
              value={name}
              onChangeText={setName}
              placeholder="Jane Smith"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="words"
            />
          </View>

          <View>
            <Text style={[styles.label, { color: colors.foreground }]}>Email</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.input, color: colors.foreground }]}
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View>
            <Text style={[styles.label, { color: colors.foreground }]}>Phone (optional)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.input, color: colors.foreground }]}
              value={phone}
              onChangeText={setPhone}
              placeholder="+1 555 000 0000"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
            />
          </View>

          <View>
            <Text style={[styles.label, { color: colors.foreground }]}>Password</Text>
            <View style={[styles.passwordWrap, { backgroundColor: colors.card, borderColor: colors.input }]}>
              <TextInput
                style={[styles.passwordInput, { color: colors.foreground }]}
                value={password}
                onChangeText={setPassword}
                placeholder="Min 6 characters"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={[styles.togglePw, { color: colors.mutedForeground }]}>{showPassword ? "Hide" : "Show"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: registerMutation.isPending ? 0.7 : 1 }]}
          onPress={handleRegister}
          disabled={registerMutation.isPending}
          activeOpacity={0.85}
        >
          <Text style={styles.submitText}>{registerMutation.isPending ? "Creating account…" : "Create Account"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.loginLink} onPress={() => router.back()}>
          <Text style={[styles.loginLinkText, { color: colors.mutedForeground }]}>
            Already have an account?{" "}
            <Text style={[styles.loginLinkBold, { color: colors.primary }]}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, gap: 20 },
  backBtn: { marginBottom: 4, alignSelf: "flex-start" },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  desc: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: -12 },
  roleRow: { flexDirection: "row", gap: 10 },
  roleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  roleBtnText: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1, flexWrap: "wrap" },
  fields: { gap: 14 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  passwordInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  togglePw: { fontSize: 13, fontFamily: "Inter_500Medium" },
  submitBtn: { borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  submitText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loginLink: { alignItems: "center", paddingVertical: 8 },
  loginLinkText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  loginLinkBold: { fontFamily: "Inter_600SemiBold" },
});
