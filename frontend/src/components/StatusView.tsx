import { ActivityIndicator, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { AmbPlaca } from "./FonsPlaca";
import { Boto } from "./Boto";

export function Carregant({ missatge }: { missatge: string }) {
  const styles = useStyles();
  const { colors } = useTema();
  return (
    <AmbPlaca>
      <SafeAreaView style={[styles.screen, styles.senseFons]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.missatge}>{missatge}</Text>
      </SafeAreaView>
    </AmbPlaca>
  );
}

export function ErrorView({ titol, missatge, onRetry }: { titol: string; missatge: string; onRetry: () => void }) {
  const styles = useStyles();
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

const useStyles = creaEstils((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },
  /** Les pantalles de càrrega deixen veure la plaça animada. */
  senseFons: { backgroundColor: "transparent" },
  missatge: { ...tipus.cos, color: colors.textMuted, textAlign: "center" },
  titol: { ...tipus.titol2, color: colors.error, textAlign: "center" },
  error: { ...tipus.cos, color: colors.text, textAlign: "center" },
}));
