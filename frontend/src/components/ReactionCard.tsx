import { Text, View } from "react-native";
import type { DecisionReaction, Profile } from "../api/types";
import { radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { Canvi } from "./Canvi";
import { Retrat } from "./Retrat";

interface Props {
  reaccio: DecisionReaction;
  perfil?: Profile;
}

/** Què en diu cada personatge i com li canvia la satisfacció. */
export function ReactionCard({ reaccio, perfil }: Props) {
  const styles = useStyles();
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

const useStyles = creaEstils((colors) => ({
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
  nom: { ...tipus.titol3, color: colors.text },
  rol: { ...tipus.petit, color: colors.textMuted },
  opinio: { ...tipus.cosCursiva, color: colors.text },
  satisfaccio: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  etiqueta: { ...tipus.etiquetaForta, color: colors.accent },
  motiu: { ...tipus.petit, color: colors.textMuted },
}));
