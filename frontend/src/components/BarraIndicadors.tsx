import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";
import type { ImpactIndicatorId, Indicator, IndicatorValues } from "../api/types";
import { colors, fonts, LLINDAR_ALERTA, radius, spacing } from "../theme";
import { DURADA_ANIMACIO, IconaIndicador } from "./IconaIndicador";

/** Noms curts perquè càpiguen sota la icona. */
const NOM_CURT: Partial<Record<string, string>> = {
  accessibilitat: "Accés",
  espaiCuidat: "Espai",
};

/** Retard entre un indicador i el següent, perquè s'omplin un darrere l'altre. */
const ESGLAO = 120;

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

/** «▲ +10», «▼ −5» o «= 0», amb color i fletxa perquè no depengui només del color. */
function Tendencia({ abans, valor, retard, senseMoviment }: { abans: number; valor: number; retard: number; senseMoviment: boolean }) {
  const opacitat = useRef(new Animated.Value(senseMoviment ? 1 : 0)).current;
  useEffect(() => {
    if (senseMoviment) {
      opacitat.setValue(1);
      return;
    }
    const animacio = Animated.timing(opacitat, {
      toValue: 1,
      duration: 250,
      delay: retard + DURADA_ANIMACIO * 0.6,
      useNativeDriver: true,
    });
    animacio.start();
    return () => animacio.stop();
  }, [opacitat, retard, senseMoviment]);

  const diferencia = valor - abans;
  const text = diferencia > 0 ? `▲ +${diferencia}` : diferencia < 0 ? `▼ −${-diferencia}` : "= 0";
  const color = diferencia > 0 ? colors.positive : diferencia < 0 ? colors.negative : colors.textMuted;
  return <Animated.Text style={[styles.tendencia, { color, opacity: opacitat }]}>{text}</Animated.Text>;
}

function Item({ id, nom, valor, abans, retard, senseMoviment }: {
  id: Indicator["id"];
  nom: string;
  valor: number;
  abans?: number;
  retard: number;
  senseMoviment: boolean;
}) {
  return (
    <View style={styles.item} accessible accessibilityLabel={etiqueta(nom, valor, abans)}>
      <IconaIndicador id={id} valor={valor} valorAbans={abans} retard={retard} senseMoviment={senseMoviment} />
      <Text style={styles.nom} numberOfLines={2}>
        {NOM_CURT[id] ?? nom}
      </Text>
      {abans !== undefined && <Tendencia abans={abans} valor={valor} retard={retard} senseMoviment={senseMoviment} />}
    </View>
  );
}

/**
 * Com està la plaça: una icona que s'omple per indicador i el rosetó de la convivència.
 * Amb `abans`, anima el canvi de la decisió: verd si puja, color d'alerta si baixa.
 */
export function BarraIndicadors({ indicadors, valors, convivencia, abans }: Props) {
  const senseMoviment = useSenseMoviment();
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
            senseMoviment={senseMoviment}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.track,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  item: { flex: 1, alignItems: "center", gap: 2 },
  nom: { fontFamily: fonts.text, fontSize: 12, lineHeight: 14, color: colors.text, textAlign: "center" },
  tendencia: { fontFamily: fonts.textNegreta, fontSize: 13, fontVariant: ["tabular-nums"] },
  separador: { width: 1, alignSelf: "stretch", backgroundColor: colors.border, marginHorizontal: 2 },
});
