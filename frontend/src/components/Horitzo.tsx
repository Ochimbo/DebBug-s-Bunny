import { View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { paleta } from "../theme";
import { useTema } from "../tema";

/** Silueta decorativa de la Seu Vella sobre el turó, amb el Segre al davant. */
export function Horitzo({ alcada = 80 }: { alcada?: number }) {
  // La silueta fa servir el color de contrast del tema: fosca de dia, clara de nit.
  const { colors } = useTema();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: alcada }}>
      <Svg width="100%" height={alcada} viewBox="0 0 390 80" preserveAspectRatio="xMidYMax slice">
        <Path d="M0 80 L0 62 C60 58 110 42 168 36 C228 31 292 44 390 56 L390 80 Z" fill={paleta.ocre} opacity={0.35} />
        <Rect x={150} y={22} width={72} height={16} fill={colors.ink} opacity={0.22} />
        <Path d="M150 22 L186 10 L222 22 Z" fill={colors.ink} opacity={0.22} />
        <Rect x={232} y={2} width={14} height={36} fill={colors.ink} opacity={0.22} />
        <Rect x={235} y={0} width={8} height={3} fill={colors.ink} opacity={0.22} />
        <Rect x={120} y={32} width={30} height={8} fill={colors.ink} opacity={0.15} />
        <Rect x={222} y={30} width={40} height={8} fill={colors.ink} opacity={0.15} />
        <Path
          d="M0 72 C40 68 80 76 120 72 C160 68 200 76 240 72 C280 68 320 76 390 71 L390 80 L0 80 Z"
          fill={paleta.segre}
          opacity={0.45}
        />
      </Svg>
    </View>
  );
}
