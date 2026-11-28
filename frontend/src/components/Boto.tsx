import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, MIN_TOUCH_TARGET, radius, spacing } from "../theme";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primari" | "secundari";
  accessibilityHint?: string;
}

export function Boto({ label, onPress, disabled = false, variant = "primari", accessibilityHint }: Props) {
  const secundari = variant === "secundari";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.boto,
        secundari && styles.secundari,
        disabled && styles.desactivat,
        pressed && !disabled && styles.premut,
      ]}
    >
      <Text style={[styles.text, secundari && styles.textSecundari]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boto: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  secundari: { backgroundColor: colors.card, borderWidth: 2, borderColor: colors.ink },
  desactivat: { opacity: 0.45 },
  premut: { opacity: 0.8 },
  text: { color: colors.accentText, fontFamily: fonts.textNegreta, fontSize: 17, textAlign: "center" },
  textSecundari: { color: colors.ink },
});
