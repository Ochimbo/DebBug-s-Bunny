import { useState } from "react";
import { View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { paleta } from "../theme";
import { useTema } from "../tema";

/** El dibuix fa 390 d'ample per 80 d'alt; el turó i el riu continuen plans pels costats. */
const AMPLE_DIBUIX = 390;
const ALT_DIBUIX = 80;

/**
 * Silueta decorativa de la Seu Vella sobre el turó, amb el Segre al davant. S'adapta a l'amplada: en
 * pantalles amples el paisatge s'allarga pels costats i la Seu Vella queda al centre, sense retallar-se.
 */
export function Horitzo({ alcada = 80 }: { alcada?: number }) {
  // La silueta fa servir el color de contrast del tema: fosca de dia, clara de nit.
  const { colors } = useTema();
  const [amplada, setAmplada] = useState(AMPLE_DIBUIX);
  // Tros del dibuix que es veu, amb la mateixa proporció que la caixa i centrat a la Seu Vella.
  const ampleVisible = (ALT_DIBUIX * amplada) / alcada;
  const x = AMPLE_DIBUIX / 2 - ampleVisible / 2;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height: alcada }}
      onLayout={(e) => setAmplada(e.nativeEvent.layout.width || AMPLE_DIBUIX)}
    >
      <Svg width="100%" height={alcada} viewBox={`${x} 0 ${ampleVisible} ${ALT_DIBUIX}`} preserveAspectRatio="xMidYMax meet">
        <Path
          d="M-4000 80 L-4000 62 L0 62 C60 58 110 42 168 36 C228 31 292 44 390 56 L4400 62 L4400 80 Z"
          fill={paleta.ocre}
          opacity={0.35}
        />
        <Rect x={150} y={22} width={72} height={16} fill={colors.ink} opacity={0.22} />
        <Path d="M150 22 L186 10 L222 22 Z" fill={colors.ink} opacity={0.22} />
        <Rect x={232} y={2} width={14} height={36} fill={colors.ink} opacity={0.22} />
        <Rect x={235} y={0} width={8} height={3} fill={colors.ink} opacity={0.22} />
        <Rect x={120} y={32} width={30} height={8} fill={colors.ink} opacity={0.15} />
        <Rect x={222} y={30} width={40} height={8} fill={colors.ink} opacity={0.15} />
        <Path
          d="M-4000 72 L0 72 C40 68 80 76 120 72 C160 68 200 76 240 72 C280 68 320 76 390 71 L4400 71 L4400 80 L-4000 80 Z"
          fill={paleta.segre}
          opacity={0.45}
        />
      </Svg>
    </View>
  );
}
