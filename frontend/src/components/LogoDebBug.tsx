import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { ilustracio, paleta } from "../theme";

const PASTANAGA = ilustracio.pastanaga.base;
const PASTANAGA_FOSCA = ilustracio.pastanaga.fosca;

/**
 * Logo de l'equip DebBug's Bunny, pla i minimalista: silueta d'un conill amb una pastanaga gran i un
 * escarabat (el «bug») a sobre. Mateix dibuix que l'artboard «Logo DebBug's Bunny» del prototip.
 * `fons` és el color del cercle: fosc sobre fons clars, ocre sobre fons foscos.
 */
export function LogoDebBug({
  mida = 160,
  fons = paleta.tinta,
  descripcio,
}: {
  mida?: number;
  fons?: string;
  descripcio?: string;
}) {
  const { tinta, pedra, horta } = paleta;
  return (
    <Svg width={mida} height={mida} viewBox="0 0 200 200" accessible={Boolean(descripcio)} accessibilityLabel={descripcio}>
      <Circle cx={100} cy={100} r={96} fill={fons} />
      {/* Conill */}
      <Rect x={72} y={28} width={20} height={78} rx={10} fill={pedra} />
      <Rect x={108} y={28} width={20} height={78} rx={10} fill={pedra} />
      <Circle cx={100} cy={124} r={42} fill={pedra} />
      <Circle cx={88} cy={118} r={4.5} fill={tinta} />
      <Circle cx={114} cy={118} r={4.5} fill={tinta} />
      {/* Pastanaga */}
      <Path d="M74 142 C62 132 54 124 55 119 C61 119 70 128 78 138 Z" fill={horta} />
      <Path d="M78 138 C74 125 73 115 77 110 C82 114 83 126 82 136 Z" fill={horta} />
      <Path d="M73 146 C62 145 52 141 50 137 C55 134 65 138 75 143 Z" fill={horta} />
      <Path d="M90.1 133.4 Q71.4 139.9 77.9 158.6 Q111.8 172.8 150 178 Q122.2 151.2 90.1 133.4 Z" fill={PASTANAGA} />
      <Path d="M126.3 168.7 L129.9 161.3 L131.7 162.1 L128.1 169.5 Z" fill={PASTANAGA_FOSCA} />
      <Path d="M139.3 174.7 L141.9 169.3 L143.7 170.1 L141.1 175.5 Z" fill={PASTANAGA_FOSCA} />
      {/* Escarabat (el «bug»), girat en la direcció de la pastanaga */}
      <G rotation={26} origin="106, 154">
        <Rect x={101.6} y={146.5} width={1.5} height={15} fill={tinta} />
        <Rect x={105.3} y={146} width={1.5} height={16} fill={tinta} />
        <Rect x={109} y={146.5} width={1.5} height={15} fill={tinta} />
        <Ellipse cx={106} cy={154} rx={7.5} ry={5} fill={tinta} />
        <Rect x={98.5} y={153.4} width={7} height={1.2} fill={PASTANAGA} />
        <Circle cx={115} cy={154} r={3} fill={tinta} />
        <Path d="M116.3 152.2 L121.3 148.2 L122.1 149.2 L117.1 153.2 Z" fill={tinta} />
        <Path d="M116.3 155.8 L121.3 159.8 L122.1 158.8 L117.1 154.8 Z" fill={tinta} />
      </G>
    </Svg>
  );
}
