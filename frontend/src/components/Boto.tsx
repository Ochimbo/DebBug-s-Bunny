import { Pressable, Text } from "react-native";
import { MIN_TOUCH_TARGET, radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primari" | "secundari";
  accessibilityHint?: string;
}

export function Boto({ label, onPress, disabled = false, variant = "primari", accessibilityHint }: Props) {
  const styles = useStyles();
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

const useStyles = creaEstils((colors) => ({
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
  text: { color: colors.accentText, ...tipus.cosNegreta, textAlign: "center" },
  textSecundari: { color: colors.ink },
}));
