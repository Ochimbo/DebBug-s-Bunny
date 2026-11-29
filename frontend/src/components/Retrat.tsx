import { Text, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import type { EstatAnim } from "../game/format";
import { colorPerfil, ilustracio, paleta } from "../theme";
import { creaEstils, useTema } from "../tema";

/**
 * Retrats plans dels perfils dins d'un arc romànic (viewBox 160×190).
 * Mateix dibuix que el prototip «La Plaça — estil visual».
 */

type Forma =
  | { t: "r"; x: number; y: number; w: number; h: number; f: string; rx?: number; o?: number }
  | { t: "p"; d: string; f: string; o?: number }
  | { t: "e"; cx: number; cy: number; rx: number; ry: number; f: string; o?: number }
  | { t: "c"; cx: number; cy: number; r: number; f: string; o?: number };

const r = (x: number, y: number, w: number, h: number, f: string, rx?: number, o?: number): Forma => ({ t: "r", x, y, w, h, f, rx, o });
const p = (d: string, f: string, o?: number): Forma => ({ t: "p", d, f, o });
const e = (cx: number, cy: number, rx: number, ry: number, f: string, o?: number): Forma => ({ t: "e", cx, cy, rx, ry, f, o });
const c = (cx: number, cy: number, radi: number, f: string, o?: number): Forma => ({ t: "c", cx, cy, r: radi, f, o });

const TINTA = paleta.tinta;
const PEDRA = paleta.pedra;
const ESPATLLES = "M20 190 C20 154 46 136 80 136 C114 136 140 154 140 190 Z";
const cap = (pell: string) => e(80, 86, 25, 31, pell);
const coll = (pell: string) => r(70, 106, 20, 34, pell);
const ulls = [c(70, 90, 3, TINTA), c(90, 90, 3, TINTA)];

const I = ilustracio;
const PELL = ilustracio.pell;

/** On va la boca principal del retrat, de quin color i com és si no se sap com està el personatge. */
interface Boca {
  x: number;
  y: number;
  color: string;
  /** `null`: sense boca (la barba d'en Jordi la tapa) quan no hi ha estat. */
  perDefecte: EstatAnim | null;
}

const RETRATS: Record<string, { descripcio: string; formes: Forma[]; boca: Boca }> = {
  veina: {
    descripcio: "La Núria, infermera, amb els seus dos fills petits al costat",
    formes: [
      p("M132 18 A12 12 0 1 0 142 36 A11 11 0 0 1 132 18 Z", PEDRA, 0.8),
      coll(PELL.veina),
      p(ESPATLLES, I.roba.uniformeInfermera),
      p("M66 134 L80 154 L94 134 Z", PELL.veina),
      r(104, 156, 16, 10, PEDRA, 2),
      cap(PELL.veina),
      c(80, 46, 13, I.cabell.fosc),
      p("M52 88 C50 62 64 52 80 52 C96 52 110 62 108 88 C100 72 92 66 80 66 C68 66 60 72 52 88 Z", I.cabell.fosc),
      r(64, 81, 12, 3, I.cabell.fosc, 1.5),
      r(84, 81, 12, 3, I.cabell.fosc, 1.5),
      r(64, 89, 12, 3, TINTA, 1.5),
      r(84, 89, 12, 3, TINTA, 1.5),
      e(70, 96, 6, 2, I.rostre.ulleres, 0.6),
      e(90, 96, 6, 2, I.rostre.ulleres, 0.6),
      p("M14 190 C14 168 22 160 34 160 C46 160 54 168 54 190 Z", paleta.ocre),
      c(34, 146, 14, PELL.veina),
      p("M20 146 C20 132 26 128 34 128 C42 128 48 132 48 146 C44 138 40 136 34 136 C28 136 24 138 20 146 Z", I.cabell.fosc),
      c(29, 148, 2, TINTA),
      c(39, 148, 2, TINTA),
      p("M30 154 C32 156 36 156 38 154 L37 153 C35 154 33 154 31 153 Z", I.rostre.boca),
      p("M110 190 C110 172 116 166 126 166 C136 166 142 172 142 190 Z", paleta.teula),
      c(126, 154, 12, PELL.veina),
      p("M114 154 C114 142 119 138 126 138 C133 138 138 142 138 154 C134 147 131 145 126 145 C121 145 118 147 114 154 Z", I.cabell.fosc),
      c(116, 142, 4, I.cabell.fosc),
      c(136, 142, 4, I.cabell.fosc),
      c(122, 156, 2, TINTA),
      c(130, 156, 2, TINTA),
      p("M122 161 C124 163 128 163 130 161 L129 160 C127 161 125 161 123 160 Z", I.rostre.boca),
    ],
    boca: { x: 80, y: 106.5, color: I.rostre.boca, perDefecte: "neutre" },
  },
  jove: {
    descripcio: "L'Arnau, amb cabells arrissats i auriculars",
    formes: [
      coll(PELL.jove),
      p(ESPATLLES, TINTA),
      p("M50 150 C50 128 64 120 80 120 C96 120 110 128 110 150 C100 140 92 136 80 136 C68 136 60 140 50 150 Z", I.roba.caputxa),
      r(70, 140, 3, 22, PEDRA),
      r(87, 140, 3, 22, PEDRA),
      cap(PELL.jove),
      p("M50 84 C48 52 64 40 80 40 C96 40 112 52 110 84 C104 66 94 60 80 60 C66 60 56 66 50 84 Z", I.cabell.fosc),
      c(58, 56, 11, I.cabell.fosc),
      c(70, 44, 12, I.cabell.fosc),
      c(80, 38, 11, I.cabell.fosc),
      c(90, 44, 12, I.cabell.fosc),
      c(102, 56, 11, I.cabell.fosc),
      c(62, 66, 7, I.cabell.fosc),
      c(98, 66, 7, I.cabell.fosc),
      p("M46 92 C46 50 114 50 114 92 L109 92 C109 57 51 57 51 92 Z", paleta.alerta),
      r(39, 78, 17, 30, paleta.alerta, 7),
      r(104, 78, 17, 30, paleta.alerta, 7),
      r(43, 84, 9, 18, TINTA, 4),
      r(108, 84, 9, 18, TINTA, 4),
      r(64, 80, 12, 3, TINTA, 1.5),
      r(84, 78, 12, 3, TINTA, 1.5),
      ...ulls,
    ],
    boca: { x: 80, y: 105, color: I.rostre.bocaJove, perDefecte: "content" },
  },
  comerciant: {
    descripcio: "La Carme, amb davantal i un cafè a la mà",
    formes: [
      coll(PELL.comerciant),
      p(ESPATLLES, TINTA),
      p("M46 190 L50 150 C62 157 98 157 110 150 L114 190 Z", PEDRA),
      r(52, 136, 6, 18, PEDRA),
      r(102, 136, 6, 18, PEDRA),
      r(68, 166, 24, 14, I.roba.butxacaDavantal, 3),
      cap(PELL.comerciant),
      p("M50 94 C46 60 62 50 80 50 C98 50 114 60 110 94 L104 94 C104 74 96 64 80 64 C66 64 58 72 56 94 Z", I.cabell.castany),
      p("M56 78 C64 62 92 56 106 76 C92 68 70 68 56 78 Z", I.cabell.castany),
      c(55, 102, 3, paleta.ocre),
      c(105, 102, 3, paleta.ocre),
      r(64, 80, 12, 3, I.cabell.castany, 1.5),
      r(84, 80, 12, 3, I.cabell.castany, 1.5),
      ...ulls,
      c(63, 100, 5, I.rostre.galtes, 0.5),
      c(97, 100, 5, I.rostre.galtes, 0.5),
      p("M112 158 C120 152 130 148 136 150 C144 154 146 172 142 190 L118 190 C122 180 122 172 112 170 Z", TINTA),
      p("M86 138 C82 132 90 128 86 122 C92 126 84 132 88 138 Z", PEDRA, 0.85),
      p("M96 138 C92 130 100 126 96 118 C102 124 94 130 98 138 Z", PEDRA, 0.85),
      r(66, 150, 10, 14, TINTA, 5),
      r(74, 142, 32, 30, TINTA, 6),
      r(77, 145, 26, 24, paleta.pedraClara, 4),
      r(77, 145, 26, 5, I.objectes.cafe),
      e(108, 160, 11, 10, PELL.comerciant),
      e(101, 151, 4, 6, PELL.comerciant),
    ],
    boca: { x: 80, y: 105.5, color: I.rostre.boca, perDefecte: "neutre" },
  },
  gran: {
    descripcio: "La Rosa, amb ulleres, xal i bastó",
    formes: [
      coll(PELL.gran),
      p(ESPATLLES, I.roba.xal),
      p("M30 160 C46 140 64 136 80 150 C96 136 114 140 130 160 C112 152 96 154 80 166 C64 154 48 152 30 160 Z", I.roba.xalClar),
      c(80, 152, 6, paleta.ocre),
      c(80, 152, 2.5, PEDRA),
      cap(PELL.gran),
      c(80, 48, 12, I.cabell.blanc),
      c(60, 64, 10, I.cabell.blanc),
      c(100, 64, 10, I.cabell.blanc),
      p("M52 90 C50 60 64 50 80 50 C96 50 110 60 108 90 C104 70 94 64 80 64 C66 64 56 70 52 90 Z", I.cabell.blanc),
      c(70, 90, 8, TINTA),
      c(70, 90, 6, PELL.gran),
      c(90, 90, 8, TINTA),
      c(90, 90, 6, PELL.gran),
      r(77, 88, 6, 2, TINTA),
      c(70, 90, 2.5, TINTA),
      c(90, 90, 2.5, TINTA),
      c(62, 102, 5, I.rostre.galtesGran, 0.5),
      c(98, 102, 5, I.rostre.galtesGran, 0.5),
      r(138, 162, 7, 28, I.objectes.basto),
      p("M138 166 C138 144 160 144 160 160 L153 160 C153 152 145 152 145 166 Z", I.objectes.basto),
      e(142, 164, 13, 10, PELL.gran),
      e(132, 158, 5, 7, PELL.gran),
    ],
    boca: { x: 80, y: 107, color: I.rostre.boca, perDefecte: "content" },
  },
  mobilitatReduida: {
    descripcio: "En Jordi, amb barba, assegut a la seva cadira de rodes",
    formes: [
      r(22, 104, 7, 60, TINTA),
      r(131, 104, 7, 60, TINTA),
      r(12, 98, 20, 9, TINTA, 4.5),
      r(128, 98, 20, 9, TINTA, 4.5),
      r(29, 112, 102, 30, TINTA, 0, 0.55),
      r(2, 150, 30, 8, TINTA, 4),
      r(128, 150, 30, 8, TINTA, 4),
      coll(PELL.mobilitatReduida),
      p(ESPATLLES, I.roba.jaqueta),
      p("M68 134 L80 146 L92 134 Z", PEDRA),
      cap(PELL.mobilitatReduida),
      p("M54 80 C54 58 66 52 80 52 C94 52 106 58 106 80 C100 68 92 64 80 64 C68 64 60 68 54 80 Z", TINTA),
      p("M56 90 C56 112 67 122 80 122 C93 122 104 112 104 90 C100 104 93 110 80 110 C67 110 60 104 56 90 Z", TINTA),
      r(70, 101, 20, 5, TINTA, 2.5),
      r(64, 80, 12, 3, TINTA, 1.5),
      r(84, 80, 12, 3, TINTA, 1.5),
      ...ulls,
      r(2, 150, 14, 50, TINTA, 7),
      r(16, 156, 5, 40, paleta.ocre, 2.5),
      r(144, 150, 14, 50, TINTA, 7),
      r(139, 156, 5, 40, paleta.ocre, 2.5),
    ],
    // Sota el bigoti, en un to clar perquè es vegi sobre la barba.
    boca: { x: 80, y: 112, color: I.rostre.galtes, perDefecte: null },
  },
};

const serrell = "M52 90 C48 61 62 49 83 49 C103 49 112 66 108 91 C104 80 100 71 94 66 C82 80 65 73 52 90 Z";
const clenxa = "M51 91 C47 64 60 48 80 48 C102 48 113 65 109 91 C100 78 89 73 72 64 C70 78 57 79 51 91 Z";
const rissos = "M53 90 C44 80 45 67 51 61 C47 50 57 40 69 43 C74 32 91 33 95 43 C108 41 117 53 111 64 C117 73 114 83 107 90 C102 73 96 64 80 64 C65 64 58 74 53 90 Z";

function avatarVei(descripcio: string, fons: string, pell: string, roba: string, cabell: string, pentinat: string, detall: Forma[]) {
  return {
    descripcio,
    fons,
    formes: [
      c(80, 72, 49, PEDRA, 0.35),
      coll(pell),
      p(ESPATLLES, roba),
      p("M62 139 L80 154 L98 139 L92 136 L80 145 L68 136 Z", PEDRA, 0.8),
      cap(pell),
      p(pentinat, cabell),
      ...ulls,
      ...detall,
    ],
    boca: { x: 80, y: 105, color: I.rostre.boca, perDefecte: "content" } as Boca,
  };
}

const AVATARS: Record<string, ReturnType<typeof avatarVei>> = {
  olivera: avatarVei("Olivera", paleta.pedraFosca, PELL.mobilitatReduida, paleta.alzina, I.cabell.fosc, rissos, [
    c(112, 153, 3, paleta.ocre), c(107, 159, 3, paleta.ocre), c(117, 159, 3, paleta.ocre),
  ]),
  teula: avatarVei("Teula", paleta.pedra, PELL.veina, paleta.teulaFosca, I.cabell.castany, serrell, [
    c(55, 102, 3, paleta.ocre), c(105, 102, 3, paleta.ocre),
  ]),
  riu: avatarVei("Riu", I.roba.uniformeInfermera, PELL.comerciant, paleta.segre, I.cabell.fosc, clenxa, [
    r(30, 170, 100, 5, PEDRA, 2, 0.65), r(22, 181, 116, 5, PEDRA, 2, 0.65),
  ]),
  espigol: avatarVei("Espígol", paleta.pedraClara, PELL.jove, I.roba.xal, I.cabell.fosc, clenxa, [
    c(70, 90, 8, TINTA), c(90, 90, 8, TINTA), c(70, 90, 6, PELL.jove), c(90, 90, 6, PELL.jove),
    r(77, 89, 6, 2, TINTA), ...ulls,
  ]),
  ocre: avatarVei("Ocre", paleta.pedraFosca, PELL.gran, paleta.ocre, I.cabell.castany, rissos, [
    r(99, 156, 16, 11, paleta.pedraClara, 2),
  ]),
  rambla: avatarVei("Rambla", paleta.horta, PELL.mobilitatReduida, paleta.teula, I.cabell.blanc, serrell, [
    p("M60 149 L97 186 L105 179 L72 143 Z", paleta.segre),
  ]),
};

function Dibuix({ forma }: { forma: Forma }) {
  switch (forma.t) {
    case "r":
      return <Rect x={forma.x} y={forma.y} width={forma.w} height={forma.h} rx={forma.rx} fill={forma.f} opacity={forma.o} />;
    case "p":
      return <Path d={forma.d} fill={forma.f} opacity={forma.o} />;
    case "e":
      return <Ellipse cx={forma.cx} cy={forma.cy} rx={forma.rx} ry={forma.ry} fill={forma.f} opacity={forma.o} />;
    case "c":
      return <Circle cx={forma.cx} cy={forma.cy} r={forma.r} fill={forma.f} opacity={forma.o} />;
  }
}

/** La boca segons l'estat: somriure, boca recta o boca cap avall. */
function formaBoca({ x, y, color }: Boca, estat: EstatAnim): Forma {
  if (estat === "neutre") return r(x - 7, y - 1.5, 14, 3, color, 1.5);
  if (estat === "content") {
    return p(`M${x - 8} ${y - 1.5} C${x - 4} ${y + 4.5} ${x + 4} ${y + 4.5} ${x + 8} ${y - 1.5} L${x + 6} ${y - 2.5} C${x + 3} ${y + 1.5} ${x - 3} ${y + 1.5} ${x - 6} ${y - 2.5} Z`, color);
  }
  return p(`M${x - 8} ${y + 3} C${x - 4} ${y - 3} ${x + 4} ${y - 3} ${x + 8} ${y + 3} L${x + 6} ${y + 4} C${x + 3} ${y} ${x - 3} ${y} ${x - 6} ${y + 4} Z`, color);
}

const TEXT_ESTAT: Record<EstatAnim, string> = {
  content: "està content",
  neutre: "no està ni content ni descontent",
  trist: "està descontent",
};

interface Props {
  perfilId: string;
  avatar?: string;
  /** Amplada en punts; l'alçada manté la proporció 160×190. */
  mida?: number;
  /** Es fa servir si el perfil no té retrat dibuixat. */
  emoji?: string;
  /** Com està el personatge (segons la satisfacció). Sense estat, la cara de sempre. */
  estat?: EstatAnim;
}

/** Retrat del perfil dins d'un arc. És decoratiu si al costat ja hi ha el nom. */
export function Retrat({ perfilId, avatar, mida = 120, emoji = "🙂", estat }: Props) {
  const styles = useStyles();
  const { colors } = useTema();
  const alcada = Math.round((mida * 190) / 160);
  const avatarTriat = avatar && Object.hasOwn(AVATARS, avatar) ? AVATARS[avatar] : undefined;
  const retrat = avatarTriat ?? RETRATS[perfilId];
  const vora = mida >= 80 ? 2 : 1.5;
  const estatBoca = estat ?? retrat?.boca.perDefecte ?? null;
  return (
    <View
      style={[styles.arc, { width: mida, height: alcada, borderTopLeftRadius: mida / 2, borderTopRightRadius: mida / 2, borderWidth: vora, backgroundColor: avatarTriat?.fons ?? colorPerfil[perfilId] ?? colors.track }]}
      accessible={Boolean(retrat)}
      accessibilityRole="image"
      accessibilityLabel={retrat ? `Retrat: ${retrat.descripcio}${estat ? `, ${TEXT_ESTAT[estat]}` : ""}` : undefined}
    >
      {retrat ? (
        <Svg width="100%" height="100%" viewBox="0 0 160 190">
          {retrat.formes.map((forma, i) => (
            <Dibuix key={i} forma={forma} />
          ))}
          {estatBoca && <Dibuix forma={formaBoca(retrat.boca, estatBoca)} />}
        </Svg>
      ) : (
        <Text style={{ fontSize: mida / 2 }} accessibilityElementsHidden importantForAccessibility="no">
          {emoji}
        </Text>
      )}
    </View>
  );
}

const useStyles = creaEstils((colors) => ({
  arc: {
    overflow: "hidden",
    borderColor: colors.ink,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
}));
