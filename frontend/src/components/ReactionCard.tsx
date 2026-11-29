import { Text, View } from "react-native";
import type { DecisionReaction, Profile } from "../api/types";
import { radius, spacing, tipus } from "../theme";
import { canviLabel, estatAnim, tendencia } from "../game/format";
import { creaEstils, useTema } from "../tema";
import { Canvi } from "./Canvi";
import { Retrat } from "./Retrat";

interface Props {
  reaccio: DecisionReaction;
  perfil?: Profile;
  /** Omple l'alçada disponible: a la graella d'ordinador, totes les targetes d'una fila fan igual. */
  omple?: boolean;
  /** Retrat més gran (ordinador). */
  gran?: boolean;
}

/** Què en diu cada personatge i com li canvia la satisfacció. */
export function ReactionCard({ reaccio, perfil, omple = false, gran = false }: Props) {
  const styles = useStyles();
  const { colors } = useTema();
  const { abans, despres } = reaccio.satisfaccio;
  const diferencia = despres - abans;
  const colorCanvi = { puja: colors.positive, baixa: colors.negative, igual: colors.neutral }[tendencia(diferencia)];
  return (
    <View style={[styles.card, omple && styles.omple]}>
      <View style={styles.header}>
        {/* El retrat és decoratiu: el nom ja és al costat. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Retrat
            perfilId={reaccio.perfil}
            avatar={perfil?.personalitzat?.seleccio.avatar}
            emoji={perfil?.emoji}
            mida={gran ? 96 : 56}
            estat={estatAnim(despres)}
          />
        </View>
        <View style={styles.qui}>
          <View style={styles.filaNom}>
            <Text style={[styles.nom, gran && styles.nomGran]} accessibilityRole="header">
              {reaccio.nom}
            </Text>
            {/* A l'ordinador, el canvi de satisfacció va al costat del nom, com al resum del mòbil. */}
            {gran && (
              <Text
                style={[styles.canviGran, { color: colorCanvi }]}
                accessibilityLabel={canviLabel(`Satisfacció de ${reaccio.nom}`, abans, despres)}
              >
                {diferencia > 0 ? `+${diferencia}` : diferencia < 0 ? `−${-diferencia}` : "0"}
              </Text>
            )}
          </View>
          <Text style={[styles.rol, gran && styles.rolGran]}>{reaccio.rol}</Text>
        </View>
      </View>
      <Text style={styles.opinio}>«{reaccio.opinio}»</Text>
      {!gran && (
        <View style={styles.satisfaccio}>
          <Text style={styles.etiqueta}>Satisfacció</Text>
          <Canvi nom={`Satisfacció de ${reaccio.nom}`} abans={abans} despres={despres} />
        </View>
      )}
      <Text style={styles.motiu}>{reaccio.motiu}</Text>
    </View>
  );
}

const useStyles = creaEstils((colors) => ({
  omple: { flex: 1 },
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
  filaNom: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm, flexWrap: "wrap" },
  nomGran: { ...tipus.titol1 },
  canviGran: { ...tipus.titol2, fontVariant: ["tabular-nums"] },
  rolGran: { ...tipus.cosMoltGran },
  rol: { ...tipus.petit, color: colors.textMuted },
  opinio: { ...tipus.cosCursiva, color: colors.text },
  satisfaccio: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  etiqueta: { ...tipus.etiquetaForta, color: colors.accent },
  motiu: { ...tipus.petit, color: colors.textMuted },
}));
