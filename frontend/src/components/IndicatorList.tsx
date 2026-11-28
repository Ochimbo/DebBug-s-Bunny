import { StyleSheet, Text, View } from "react-native";
import type { Convivencia, ImpactIndicatorId, Indicator, IndicatorValues } from "../api/types";
import { colors, radius, spacing } from "../theme";
import { Canvi } from "./Canvi";

interface Props {
  indicadors: Indicator[];
  abans: IndicatorValues;
  despres: IndicatorValues;
  convivencia: { abans: Convivencia; despres: Convivencia };
}

function Fila({ indicador, abans, despres, destacat = false }: {
  indicador: Indicator;
  abans: number;
  despres: number;
  destacat?: boolean;
}) {
  return (
    <View style={[styles.fila, destacat && styles.destacat]}>
      <View style={styles.capFila}>
        <Text style={styles.nom}>
          <Text accessibilityElementsHidden importantForAccessibility="no">
            {indicador.emoji}{" "}
          </Text>
          {indicador.nom}
        </Text>
        <Canvi nom={indicador.nom} abans={abans} despres={despres} />
      </View>
      {/* La barra és decorativa: el valor ja es llegeix al text. */}
      <View style={styles.pista} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[styles.barra, { width: `${Math.max(0, Math.min(100, despres))}%` }]} />
      </View>
    </View>
  );
}

/** Indicadors de la plaça abans i després de la decisió, amb la convivència destacada al final. */
export function IndicatorList({ indicadors, abans, despres, convivencia }: Props) {
  const impactes = indicadors.filter((i) => i.origen === "impactes");
  const indicadorConvivencia = indicadors.find((i) => i.id === "convivencia");
  return (
    <View style={styles.llista}>
      {impactes.map((indicador) => {
        const id = indicador.id as ImpactIndicatorId;
        return <Fila key={id} indicador={indicador} abans={abans[id]} despres={despres[id]} />;
      })}
      {indicadorConvivencia && (
        <Fila
          indicador={indicadorConvivencia}
          abans={convivencia.abans.valor}
          despres={convivencia.despres.valor}
          destacat
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  llista: { gap: spacing.sm },
  fila: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  destacat: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  capFila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  nom: { fontSize: 15, fontWeight: "600", color: colors.text },
  pista: { height: 8, borderRadius: 4, backgroundColor: colors.track, overflow: "hidden" },
  barra: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
});
