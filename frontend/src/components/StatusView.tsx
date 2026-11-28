import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing } from "../theme";
import { Boto } from "./Boto";

export function Carregant({ missatge }: { missatge: string }) {
  return (
    <SafeAreaView style={styles.screen}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={styles.missatge}>{missatge}</Text>
    </SafeAreaView>
  );
}

export function ErrorView({ titol, missatge, onRetry }: { titol: string; missatge: string; onRetry: () => void }) {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.titol} accessibilityRole="header">
        {titol}
      </Text>
      <Text style={styles.error} accessibilityLiveRegion="polite">
        {missatge}
      </Text>
      <Boto label="Torna-ho a provar" onPress={onRetry} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },
  missatge: { fontSize: 16, lineHeight: 22, color: colors.textMuted, textAlign: "center" },
  titol: { fontSize: 20, fontWeight: "700", color: colors.error, textAlign: "center" },
  error: { fontSize: 15, lineHeight: 21, color: colors.text, textAlign: "center" },
});
