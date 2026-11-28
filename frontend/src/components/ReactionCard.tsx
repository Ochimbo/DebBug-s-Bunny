import { StyleSheet, Text, View } from "react-native";
import type { DecisionReaction, Profile } from "../api/types";
import { colors, fonts, radius, spacing } from "../theme";
import { Canvi } from "./Canvi";
import { Retrat } from "./Retrat";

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
        {/* El retrat és decoratiu: el nom ja és al costat. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Retrat perfilId={reaccio.perfil} emoji={perfil?.emoji} mida={56} />
        </View>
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
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: "row", alignItems: "flex-end", gap: spacing.md },
  qui: { flexShrink: 1, paddingBottom: 2 },
  nom: { fontFamily: fonts.titol, fontSize: 21, color: colors.text },
  rol: { fontFamily: fonts.text, fontSize: 15, color: colors.textMuted },
  opinio: { fontFamily: fonts.textCursiva, fontSize: 17, lineHeight: 24, color: colors.text },
  satisfaccio: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  etiqueta: { fontFamily: fonts.titol, fontSize: 15, color: colors.accent },
  motiu: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21, color: colors.textMuted },
});
