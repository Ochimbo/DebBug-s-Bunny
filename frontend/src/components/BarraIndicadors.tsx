import { useEffect, useState } from "react";
import { AccessibilityInfo, Text, View } from "react-native";
import type { ImpactIndicatorId, Indicator, IndicatorValues } from "../api/types";
import { LLINDAR_ALERTA, radius, spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { useDisseny } from "../disseny";
import { IconaIndicador } from "./IconaIndicador";

/** Noms curts perquè càpiguen sota la icona. */
const NOM_CURT: Partial<Record<string, string>> = {
  accessibilitat: "Accés",
  espaiCuidat: "Espai",
  seguretat: "Seguretat",
};

/** Retard entre un indicador i el següent, perquè s'omplin un darrere l'altre. */
const ESGLAO = 150;

interface Props {
  indicadors: Indicator[];
  valors: IndicatorValues;
  convivencia: number;
  /** Valors d'abans de la decisió: si hi són, la barra anima el canvi i diu sota cada icona si puja o baixa. */
  abans?: { valors: IndicatorValues; convivencia: number };
}

/** True si la persona té activada l'opció del sistema de reduir el moviment. */
function useSenseMoviment(): boolean {
  const [reduir, setReduir] = useState(false);
  useEffect(() => {
    let viu = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((valor) => viu && setReduir(valor))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduir);
    return () => {
      viu = false;
      sub.remove();
    };
  }, []);
  return reduir;
}

function etiqueta(nom: string, valor: number, abans?: number): string {
  const alerta = valor <= LLINDAR_ALERTA ? ", en alerta" : "";
  if (abans === undefined) return `${nom}: ${valor} de 100${alerta}`;
  const diferencia = valor - abans;
  if (diferencia === 0) return `${nom}: es manté a ${valor} de 100${alerta}`;
  return `${nom}: ${diferencia > 0 ? "puja" : "baixa"} de ${abans} a ${valor}${alerta}`;
}

/** «▲ +10», «▼ −5» o «= 0», amb color i fletxa perquè no depengui només del color. Surt de seguida. */
function Tendencia({ abans, valor }: { abans: number; valor: number }) {
  const styles = useStyles();
  const { colors } = useTema();
  const diferencia = valor - abans;
  const text = diferencia > 0 ? `▲ +${diferencia}` : diferencia < 0 ? `▼ −${-diferencia}` : "= 0";
  const color = diferencia > 0 ? colors.positive : diferencia < 0 ? colors.negative : colors.textMuted;
  return <Text style={[styles.tendencia, { color }]}>{text}</Text>;
}

function Item({ id, nom, valor, abans, retard, senseMoviment, ample = 1, mostrarNom }: {
  id: Indicator["id"];
  nom: string;
  valor: number;
  abans?: number;
  retard: number;
  senseMoviment: boolean;
  /** Proporció d'amplada respecte de les altres icones (la convivència en necessita més per al nom). */
  ample?: number;
  mostrarNom: boolean;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.item, { flex: ample }]} accessible accessibilityLabel={etiqueta(nom, valor, abans)}>
      <IconaIndicador id={id} valor={valor} valorAbans={abans} retard={retard} senseMoviment={senseMoviment} />
      {mostrarNom && (
        <Text style={styles.nom} numberOfLines={2}>
          {NOM_CURT[id] ?? nom}
        </Text>
      )}
      <Text style={styles.percentatge}>{Math.round(valor)}%</Text>
      {abans !== undefined && <Tendencia abans={abans} valor={valor} />}
    </View>
  );
}

/**
 * Com està la plaça: una icona que s'omple per indicador i el rosetó de la convivència.
 * Amb `abans`, anima el canvi de la decisió: verd si puja, color d'alerta si baixa.
 */
export function BarraIndicadors({ indicadors, valors, convivencia, abans }: Props) {
  const styles = useStyles();
  const senseMoviment = useSenseMoviment();
  const { esAmple } = useDisseny();
  const impactes = indicadors.filter((i) => i.origen === "impactes");
  const conv = indicadors.find((i) => i.id === "convivencia");
  return (
    <View style={styles.barra} accessibilityRole="summary" accessibilityLabel="Com està la plaça">
      {impactes.map((i, index) => {
        const id = i.id as ImpactIndicatorId;
        return (
          <Item
            key={id}
            id={id}
            nom={i.nom}
            valor={valors[id]}
            abans={abans?.valors[id]}
            retard={index * ESGLAO}
            senseMoviment={senseMoviment}
            mostrarNom={esAmple}
          />
        );
      })}
      {conv && (
        <>
          <View style={styles.separador} />
          <Item
            id="convivencia"
            nom={conv.nom}
            valor={convivencia}
            abans={abans?.convivencia}
            retard={impactes.length * ESGLAO}
            ample={1.4}
            senseMoviment={senseMoviment}
            mostrarNom={esAmple}
          />
        </>
      )}
    </View>
  );
}

const useStyles = creaEstils((colors) => ({
  barra: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.track,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  item: { flex: 1, alignItems: "center", gap: 2 },
  nom: { ...tipus.minim, color: colors.text, textAlign: "center" },
  percentatge: { ...tipus.minimNegreta, color: colors.text, fontVariant: ["tabular-nums"] },
  tendencia: { ...tipus.minimNegreta, fontVariant: ["tabular-nums"] },
  separador: { width: 1, alignSelf: "stretch", backgroundColor: colors.border, marginHorizontal: 2 },
}));
