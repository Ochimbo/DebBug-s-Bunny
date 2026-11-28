import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProfileCard } from "../components/ProfileCard";
import { useGameContent } from "../game/useGameContent";
import { colors, radius, spacing } from "../theme";

function Capcalera() {
  return (
    <View style={styles.capcalera}>
      <Text style={styles.titol} accessibilityRole="header">
        La Plaça
      </Text>
      <Text style={styles.subtitol}>Qui comparteix la plaça? Cada decisió els afecta diferent.</Text>
    </View>
  );
}

function Separador() {
  return <View style={styles.separador} />;
}

export function PerfilsScreen() {
  const { state, reload } = useGameContent();

  if (state.status === "loading") {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.subtitol}>Obrint la plaça…</Text>
      </SafeAreaView>
    );
  }

  if (state.status === "error") {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.errorTitol}>No s'ha pogut carregar el joc</Text>
        <Text style={styles.errorText} accessibilityLiveRegion="polite">
          {state.message}
        </Text>
        <Pressable
          onPress={reload}
          accessibilityRole="button"
          style={({ pressed }) => [styles.boto, pressed && styles.botoPremut]}
        >
          <Text style={styles.botoText}>Torna-ho a provar</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <FlatList
        data={state.content.perfils}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProfileCard profile={item} />}
        ListHeaderComponent={Capcalera}
        ItemSeparatorComponent={Separador}
        contentContainerStyle={styles.llista}
      />
    </SafeAreaView>
  );
}

const MAX_CONTENT_WIDTH = 640;
const MIN_TOUCH_TARGET = 48;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: "center", justifyContent: "center", padding: spacing.lg, gap: spacing.md },
  llista: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  separador: { height: spacing.md },
  capcalera: { marginBottom: spacing.md, gap: spacing.xs },
  titol: { fontSize: 32, fontWeight: "800", color: colors.text },
  subtitol: { fontSize: 16, lineHeight: 22, color: colors.textMuted },
  errorTitol: { fontSize: 20, fontWeight: "700", color: colors.error, textAlign: "center" },
  errorText: { fontSize: 15, lineHeight: 21, color: colors.text, textAlign: "center" },
  boto: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
  },
  botoPremut: { opacity: 0.8 },
  botoText: { color: colors.accentText, fontSize: 16, fontWeight: "700" },
});
