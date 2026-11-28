import { Text, View } from "react-native";
import type { Convivencia, ImpactIndicatorId, Indicator, IndicatorValues } from "../api/types";
import { radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { Canvi } from "./Canvi";
import { IconaIndicador } from "./IconaIndicador";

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
  const styles = useStyles();
  return (
    <View style={[styles.fila, destacat && styles.destacat]}>
      {/* La icona és decorativa: el valor ja es llegeix al text del canvi. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <IconaIndicador id={indicador.id} valor={despres} mida={36} />
      </View>
      <View style={styles.cos}>
        <Text style={styles.nom}>{indicador.nom}</Text>
        <Canvi nom={indicador.nom} abans={abans} despres={despres} />
      </View>
    </View>
  );
}

/** Indicadors de la plaça abans i després de la decisió, amb la convivència destacada al final. */
export function IndicatorList({ indicadors, abans, despres, convivencia }: Props) {
  const styles = useStyles();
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

const useStyles = creaEstils((colors) => ({
  llista: { gap: spacing.sm },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  destacat: { backgroundColor: colors.track, borderColor: colors.ink, borderWidth: 2 },
  cos: { flex: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  nom: { ...tipus.etiqueta, color: colors.text },
}));
