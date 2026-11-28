import { Text } from "react-native";
import { canviLabel, canviText, tendencia } from "../game/format";
import { tipus } from "../theme";
import { creaEstils, useTema } from "../tema";

const FLETXA = { puja: "▲", baixa: "▼", igual: "■" } as const;

/** «▲ 50 → 75 (+25)», amb color, fletxa i signe, i una etiqueta clara per a lectors de pantalla. */
export function Canvi({ nom, abans, despres }: { nom: string; abans: number; despres: number }) {
  const styles = useStyles();
  const { colors } = useTema();
  const COLOR = { puja: colors.positive, baixa: colors.negative, igual: colors.neutral } as const;
  const t = tendencia(despres - abans);
  return (
    <Text style={[styles.canvi, { color: COLOR[t] }]} accessibilityLabel={canviLabel(nom, abans, despres)}>
      {FLETXA[t]} {canviText(abans, despres)}
    </Text>
  );
}

const useStyles = creaEstils((colors) => ({
  canvi: { ...tipus.petitNegreta, fontVariant: ["tabular-nums"] },
}));
