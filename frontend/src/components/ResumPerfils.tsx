import { StyleSheet, Text, View } from "react-native";
import type { DecisionReaction } from "../api/types";
import { canviLabel, tendencia } from "../game/format";
import { colors, fonts, spacing } from "../theme";
import { Retrat } from "./Retrat";

/** «+25», «−10» o «0»: el signe diu si puja o baixa, a més del color. */
const diferencia = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0");
const COLOR = { puja: colors.positive, baixa: colors.negative, igual: colors.neutral } as const;

/** Un perfil: retrat gran, nom, rol i com li ha canviat la satisfacció. */
function Perfil({ reaccio }: { reaccio: DecisionReaction }) {
  const { abans, despres } = reaccio.satisfaccio;
  const t = tendencia(despres - abans);
  return (
    <View
      style={styles.perfil}
      accessible
      accessibilityLabel={`${reaccio.nom}, ${reaccio.rol}. ${canviLabel("Satisfacció", abans, despres)}`}
    >
      <Retrat perfilId={reaccio.perfil} mida={104} />
      <Text style={styles.nom}>{reaccio.nom}</Text>
      <Text style={styles.rol} numberOfLines={2}>
        {reaccio.rol}
      </Text>
      <Text style={[styles.canvi, { color: COLOR[t] }]}>{diferencia(despres - abans)}</Text>
    </View>
  );
}

/**
 * Efecte de la decisió en cada perfil d'un cop d'ull: els 5 retrats en gran (3 a dalt i 2 a baix),
 * amb el nom, el rol i si la satisfacció puja o baixa. Els detalls són més avall, a «Què en diuen».
 */
export function ResumPerfils({ reaccions }: { reaccions: DecisionReaction[] }) {
  return (
    <View style={styles.graella}>
      {reaccions.map((r) => (
        <Perfil key={r.perfil} reaccio={r} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  graella: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    rowGap: spacing.md,
  },
  // Un terç de l'amplada: 3 a la primera fila i els 2 restants centrats a la segona.
  perfil: { width: "33.33%", alignItems: "center", gap: 2, paddingHorizontal: spacing.xs },
  nom: { fontFamily: fonts.titol, fontSize: 18, color: colors.text, marginTop: spacing.xs, textAlign: "center" },
  rol: { fontFamily: fonts.text, fontSize: 13, lineHeight: 15, color: colors.textMuted, textAlign: "center" },
  canvi: { fontFamily: fonts.textNegreta, fontSize: 18, fontVariant: ["tabular-nums"], textAlign: "center", marginTop: 2 },
});
