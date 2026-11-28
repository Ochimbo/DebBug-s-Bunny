import { StyleSheet, Text } from "react-native";
import { canviLabel, canviText, tendencia } from "../game/format";
import { colors, fonts } from "../theme";

const FLETXA = { puja: "▲", baixa: "▼", igual: "■" } as const;
const COLOR = { puja: colors.positive, baixa: colors.negative, igual: colors.neutral } as const;

/** «▲ 50 → 75 (+25)», amb color, fletxa i signe, i una etiqueta clara per a lectors de pantalla. */
export function Canvi({ nom, abans, despres }: { nom: string; abans: number; despres: number }) {
  const t = tendencia(despres - abans);
  return (
    <Text style={[styles.canvi, { color: COLOR[t] }]} accessibilityLabel={canviLabel(nom, abans, despres)}>
      {FLETXA[t]} {canviText(abans, despres)}
    </Text>
  );
}

const styles = StyleSheet.create({
  canvi: { fontFamily: fonts.textNegreta, fontSize: 15, fontVariant: ["tabular-nums"] },
});
