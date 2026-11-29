import { Text, View } from "react-native";
import type { DecisionReaction, Profile } from "../api/types";
import { canviLabel, estatAnim, tendencia } from "../game/format";
import { spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { useDisseny } from "../disseny";
import { Retrat } from "./Retrat";

/** «+25», «−10» o «0»: el signe diu si puja o baixa, a més del color. */
const diferencia = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0");

/** Un perfil: retrat gran, nom, rol i com li ha canviat la satisfacció. */
function Perfil({ reaccio, perfil }: { reaccio: DecisionReaction; perfil?: Profile }) {
  const styles = useStyles();
  const { colors } = useTema();
  const { esAmple } = useDisseny();
  const COLOR = { puja: colors.positive, baixa: colors.negative, igual: colors.neutral } as const;
  const { abans, despres } = reaccio.satisfaccio;
  const t = tendencia(despres - abans);
  return (
    <View
      style={[styles.perfil, esAmple && styles.perfilAmple]}
      accessible
      accessibilityLabel={`${reaccio.nom}, ${reaccio.rol}. ${canviLabel("Satisfacció", abans, despres)}`}
    >
      <Retrat perfilId={reaccio.perfil} avatar={perfil?.personalitzat?.seleccio.avatar} emoji={perfil?.emoji} mida={104} estat={estatAnim(despres)} />
      <Text style={styles.nom}>{reaccio.nom}</Text>
      <Text style={styles.rol} numberOfLines={2}>
        {reaccio.rol}
      </Text>
      <Text style={[styles.canvi, { color: COLOR[t] }]}>{diferencia(despres - abans)}</Text>
    </View>
  );
}

/**
 * Efecte de la decisió en cada perfil d'un cop d'ull, en una graella de retrats,
 * amb el nom, el rol i si la satisfacció puja o baixa. Els detalls són més avall, a «Què en diuen».
 */
export function ResumPerfils({ reaccions, perfils }: { reaccions: DecisionReaction[]; perfils: ReadonlyMap<string, Profile> }) {
  const styles = useStyles();
  return (
    <View style={styles.graella}>
      {reaccions.map((r) => (
        <Perfil key={r.perfil} reaccio={r} perfil={perfils.get(r.perfil)} />
      ))}
    </View>
  );
}

const useStyles = creaEstils((colors) => ({
  graella: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    rowGap: spacing.md,
  },
  // Un terç de l'amplada: 3 a la primera fila i els 2 restants centrats a la segona.
  perfil: { width: "33.33%", minWidth: 112, alignItems: "center", gap: 2, paddingHorizontal: spacing.xs },
  // A l'ordinador, els 5 en una sola fila.
  perfilAmple: { width: "20%" },
  nom: { ...tipus.titol3, color: colors.text, marginTop: spacing.xs, textAlign: "center" },
  rol: { ...tipus.minim, color: colors.textMuted, textAlign: "center" },
  canvi: { ...tipus.xifra, fontVariant: ["tabular-nums"], textAlign: "center", marginTop: 2 },
}));
