import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { IndicatorId } from "../api/types";
import { type ColorsTema, LLINDAR_ALERTA } from "../theme";
import { useTema } from "../tema";

/**
 * Icona de cada indicador (viewBox 48×48). Totes les parts van en el mateix sentit perquè la regla
 * «nonzero» ompli la forma sencera; els forats (anells, finestres del rosetó) van en sentit contrari.
 */
export const ICONES: Record<IndicatorId, string> = {
  /** Lluna: el descans nocturn. */
  descans: "M30 5 A19 19 0 1 0 43 33 A17 17 0 0 1 30 5 Z",
  /** Roda de cadira de rodes, amb 8 radis i boixa. */
  accessibilitat:
    "M24 5 A19 19 0 1 1 23.99 5 Z M24 11 A13 13 0 1 0 24.01 11 Z M22.5 11 H25.5 V37 H22.5 Z M11 22.5 H37 V25.5 H11 Z " +
    "M15.2 13 L35 32.8 L32.8 35 L13 15.2 Z M32.8 13 L35 15.2 L15.2 35 L13 32.8 Z M24 20 A4 4 0 1 1 23.99 20 Z",
  /** Euro. */
  economia:
    "M38.31 12.69 A16 16 0 1 0 38.31 35.31 L34.78 31.78 A11 11 0 1 1 34.78 16.22 Z M6 19 V22 H30 V19 Z M6 26 V29 H30 V26 Z",
  /** Dues persones. */
  vidaSocial:
    "M16 8 A6 6 0 1 1 15.99 8 Z M32 8 A6 6 0 1 1 31.99 8 Z M6 42 C6 30 10 25 16 25 C22 25 26 30 26 42 Z " +
    "M22 42 C22 30 26 25 32 25 C38 25 42 30 42 42 Z",
  /** Pi. */
  espaiCuidat: "M24 4 L34 18 L14 18 Z M24 12 L38 30 L10 30 Z M24 22 L42 40 L6 40 Z M21.5 40 H26.5 V44 H21.5 Z",
  /** Fanal: la seguretat percebuda, sobretot de nit. */
  seguretat:
    "M22 4 H26 V7 H22 Z M16 7 H32 L36 16 H12 Z M15 17 H33 L29 24 H19 Z M22.5 24 H25.5 V40 H22.5 Z " +
    "M17 40 H31 V44 H17 Z",
  /** Rosetó de la Seu Vella. */
  convivencia:
    "M24 4 A20 20 0 1 1 23.99 4 Z M35.5 19.5 A4.5 4.5 0 1 0 35.51 19.5 Z M29.75 29.46 A4.5 4.5 0 1 0 29.76 29.46 Z " +
    "M18.25 29.46 A4.5 4.5 0 1 0 18.26 29.46 Z M12.5 19.5 A4.5 4.5 0 1 0 12.51 19.5 Z M18.25 9.54 A4.5 4.5 0 1 0 18.26 9.54 Z " +
    "M29.75 9.54 A4.5 4.5 0 1 0 29.76 9.54 Z M24 20 A4 4 0 1 0 24.01 20 Z M24 22 A2 2 0 1 1 23.99 22 Z",
};

/** La forma ocupa de y=4 a y=44 del viewBox (48): el farciment puja dins d'aquest tram. */
const DALT = 4;
const BAIX = 44;

/** Durada de l'animació d'un indicador quan canvia, perquè es vegi com s'adapta la plaça. */
export const DURADA_ANIMACIO = 1500;

interface Props {
  id: IndicatorId;
  /** De 0 a 100. */
  valor: number;
  /**
   * Valor d'abans de la decisió. Si hi és, la icona s'omple animant des d'aquest valor fins a `valor`,
   * en verd si puja i en color d'alerta si baixa.
   */
  valorAbans?: number;
  /** Retard abans de començar l'animació, per escalonar els indicadors. */
  retard?: number;
  /** Sense animació (p. ex. si la persona té activada l'opció de reduir el moviment). */
  senseMoviment?: boolean;
  mida?: number;
}

const limita = (v: number) => Math.max(0, Math.min(100, v));

/** Color del farciment: segons la tendència si hi ha valor d'abans, i si no, segons el llindar d'alerta. */
export function colorFarciment(colors: ColorsTema, valor: number, valorAbans?: number): string {
  if (valorAbans !== undefined && valor !== valorAbans) {
    return valor > valorAbans ? colors.positive : colors.negative;
  }
  return valor <= LLINDAR_ALERTA ? colors.alerta : colors.ink;
}

/**
 * Anima un valor de 0 a 100 des de `valorAbans` fins a `valor`. Sense `valorAbans` o sense moviment,
 * salta directament al valor final.
 */
export function useNivellAnimat(valor: number, valorAbans: number | undefined, retard: number, senseMoviment: boolean) {
  const nivell = useRef(new Animated.Value(limita(valorAbans ?? valor))).current;
  useEffect(() => {
    if (senseMoviment || valorAbans === undefined) {
      nivell.setValue(limita(valor));
      return;
    }
    nivell.setValue(limita(valorAbans));
    const animacio = Animated.timing(nivell, {
      toValue: limita(valor),
      duration: DURADA_ANIMACIO,
      delay: retard,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    });
    animacio.start();
    return () => animacio.stop();
  }, [nivell, valor, valorAbans, retard, senseMoviment]);
  return nivell;
}

/**
 * Icona que s'omple de baix a dalt segons el valor.
 * La icona clara fa de fons; la plena és la mateixa figura dins d'una capa que creix d'alçada des de baix
 * (amb overflow ocult), així s'omple uniforme encara que la icona estigui feta de diverses peces.
 * És decorativa: qui la fa servir posa el valor en una etiqueta d'accessibilitat.
 */
export function IconaIndicador({ id, valor, valorAbans, retard = 0, senseMoviment = false, mida = 38 }: Props) {
  const nivell = useNivellAnimat(valor, valorAbans, retard, senseMoviment);
  const { colors } = useTema();
  const escala = mida / 48;
  // A 0 no es veu res; a partir de 0,5 ja es veu el fons de la forma.
  const alcada = nivell.interpolate({
    inputRange: [0, 0.5, 100],
    outputRange: [0, (48 - BAIX + 0.2) * escala, (48 - DALT) * escala],
  });
  const d = ICONES[id];

  return (
    <View style={{ width: mida, height: mida }} accessible={false}>
      <Svg width={mida} height={mida} viewBox="0 0 48 48" style={{ position: "absolute", left: 0, top: 0 }}>
        <Path d={d} fill={colors.ink} opacity={0.18} />
      </Svg>
      <Animated.View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: alcada, overflow: "hidden" }}>
        <Svg width={mida} height={mida} viewBox="0 0 48 48" style={{ position: "absolute", left: 0, bottom: 0 }}>
          <Path d={d} fill={colorFarciment(colors, valor, valorAbans)} />
        </Svg>
      </Animated.View>
    </View>
  );
}
