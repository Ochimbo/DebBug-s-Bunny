import { StyleSheet, Text, View } from "react-native";
import type { DecisionReaction, Profile } from "../api/types";
import { colors, radius, spacing } from "../theme";
import { Canvi } from "./Canvi";

interface Props {
  reaccio: DecisionReaction;
  perfil?: Profile;
}

/** Què en diu cada personatge i com li canvia la satisfacció. */
export function ReactionCard({ reaccio, perfil }: Props) {
  const { abans, despres } = reaccio.satisfaccio;
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
          {perfil?.emoji ?? "🙂"}
        </Text>
        <View style={styles.qui}>
          <Text style={styles.nom} accessibilityRole="header">
            {reaccio.nom}
          </Text>
          <Text style={styles.rol}>{reaccio.rol}</Text>
        </View>
      </View>
      <Text style={styles.opinio}>«{reaccio.opinio}»</Text>
      <View style={styles.satisfaccio}>
        <Text style={styles.etiqueta}>Satisfacció</Text>
        <Canvi nom={`Satisfacció de ${reaccio.nom}`} abans={abans} despres={despres} />
      </View>
      <Text style={styles.motiu}>{reaccio.motiu}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  emoji: { fontSize: 30 },
  qui: { flexShrink: 1 },
  nom: { fontSize: 18, fontWeight: "700", color: colors.text },
  rol: { fontSize: 13, color: colors.textMuted },
  opinio: { fontSize: 16, lineHeight: 23, color: colors.text, fontStyle: "italic" },
  satisfaccio: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  etiqueta: { fontSize: 13, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  motiu: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
