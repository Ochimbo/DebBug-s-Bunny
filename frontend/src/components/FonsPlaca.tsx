import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from "react-native-svg";
import { escenaPlaca, ilustracio, paleta, tipus, VEL_FONS, type ColorsEscena } from "../theme";
import { useTema } from "../tema";
import { useDisseny } from "../disseny";
import { type EstatAnim, estatAnim, SATISFACCIO_INICIAL } from "../game/format";

/**
 * Fons animat de la Plaça de Sant Joan: la plaça vista des de dalt amb la perspectiva de la foto de referència i
 * els cinc personatges passejant. Només surt a la intro, al tutorial («Com es juga») i a les pantalles de càrrega, amb
 * un vel del color de fons perquè el text es llegeixi. És decoratiu: el lector de pantalla no el llegeix i no rep tocs.
 */

type Punt = [number, number, number];

/** Càmera alçada uns 15 m sobre la plaça, mirant cap a l'església. */
const CAM = { x: 0, y: 15, z: -9, horitzo: 235, focal: 930, cx: 640 };

function projecta([x, y, z]: Punt): [number, number, number] {
  const dz = Math.max(0.6, z - CAM.z);
  return [CAM.cx + ((x - CAM.x) * CAM.focal) / dz, CAM.horitzo - ((y - CAM.y) * CAM.focal) / dz, dz];
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Un element de l'escena amb la seva profunditat, per pintar-los de lluny a prop. */
interface Peca {
  z: number;
  el: ReactElement;
}

function construeixEscena(C: ColorsEscena): Peca[] {
  const peces: Peca[] = [];
  let n = 0;
  const clau = () => `e${n++}`;

  const poligon = (pts: Punt[], fill: string, stroke = "none", sw = 0, zBias = 0) => {
    const p = pts.map(projecta);
    const z = p.reduce((s, q) => s + q[2], 0) / p.length + zBias;
    const points = p.map((q) => `${r1(q[0])},${r1(q[1])}`).join(" ");
    peces.push({
      z,
      el: <Polygon key={clau()} points={points} fill={fill} stroke={stroke} strokeWidth={sw} />,
    });
  };
  // Els terrats per sobre de la càmera no es veuen.
  const terrat = (pts: Punt[], y: number, fill: string, zBias = 0) => {
    if (y < CAM.y) poligon(pts, fill, "none", 0, zBias);
  };
  const linia = (a3: Punt, b3: Punt, stroke: string, sw = 1.5, zBias = 0) => {
    const a = projecta(a3);
    const b = projecta(b3);
    peces.push({
      z: (a[2] + b[2]) / 2 + zBias,
      el: (
        <Line
          key={clau()}
          x1={r1(a[0])}
          y1={r1(a[1])}
          x2={r1(b[0])}
          y2={r1(b[1])}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinecap="round"
        />
      ),
    });
  };
  const propi = (z: number, el: (k: string) => ReactElement) => peces.push({ z, el: el(clau()) });
  interface Cares {
    davant?: string;
    dreta?: string;
    esquerra?: string;
    dalt?: string;
  }
  const caixa = (x1: number, x2: number, y1: number, y2: number, z1: number, z2: number, c: Cares, zBias = 0) => {
    if (c.davant)
      poligon(
        [
          [x1, y1, z1],
          [x2, y1, z1],
          [x2, y2, z1],
          [x1, y2, z1],
        ],
        c.davant,
        "none",
        0,
        zBias,
      );
    if (c.dreta && x2 < CAM.x)
      poligon(
        [
          [x2, y1, z1],
          [x2, y1, z2],
          [x2, y2, z2],
          [x2, y2, z1],
        ],
        c.dreta,
        "none",
        0,
        zBias,
      );
    if (c.esquerra && x1 > CAM.x)
      poligon(
        [
          [x1, y1, z2],
          [x1, y1, z1],
          [x1, y2, z1],
          [x1, y2, z2],
        ],
        c.esquerra,
        "none",
        0,
        zBias,
      );
    if (c.dalt)
      terrat(
        [
          [x1, y2, z1],
          [x2, y2, z1],
          [x2, y2, z2],
          [x1, y2, z2],
        ],
        y2,
        c.dalt,
        zBias,
      );
  };

  // Junts del paviment.
  for (let z = 12; z <= 56; z += 4) linia([-28, 0.01, z], [22, 0.01, z], C.terraLinia, 1, 90);
  for (let x = -24; x <= 20; x += 4) linia([x, 0.01, 10], [x, 0.01, 56], C.terraLinia, 1, 90);

  // Edificis del fons a la dreta i església de Sant Joan.
  caixa(12.2, 19.5, 0, 29, 68, 76, { davant: C.mao, esquerra: C.maoCostat });
  caixa(9.2, 15.8, 0, 23, 62, 68, { davant: C.beix, esquerra: C.beixCostat });
  const ix1 = -9.5;
  const ix2 = 10.5;
  const icx = 0.5;
  const iz = 57;
  caixa(9.8, 13.5, 0, 19.5, 59.5, 69, {
    davant: C.esglesiaOmbra,
    dreta: C.esglesiaOmbra,
  });
  caixa(12.2, 13.1, 19.5, 25.0, 62, 63, {
    davant: C.esglesia,
    esquerra: C.esglesiaOmbra,
  });
  poligon(
    [
      [ix1, 0, iz],
      [ix2, 0, iz],
      [ix2, 24, iz],
      [icx + 4.8, 24, iz],
      [icx, 28.4, iz],
      [icx - 4.8, 24, iz],
      [ix1, 24, iz],
    ],
    C.esglesia,
    C.esglesiaOmbra,
    1,
  );
  poligon(
    [
      [ix2, 0, iz],
      [ix2, 0, 69],
      [ix2, 23.5, 69],
      [ix2, 24, iz],
    ],
    C.esglesiaOmbra,
  );
  for (const px of [-9.5, -4.6, 5.6, 10.5]) {
    poligon(
      [
        [px - 0.35, 0, iz - 0.08],
        [px + 0.35, 0, iz - 0.08],
        [px + 0.35, 24, iz - 0.08],
        [px - 0.35, 24, iz - 0.08],
      ],
      C.esglesiaMotllura,
      "none",
      0,
      -0.1,
    );
  }
  for (const iy of [9, 15.6, 23.4]) {
    poligon(
      [
        [ix1 - 0.1, iy, iz - 0.1],
        [ix2 + 0.1, iy, iz - 0.1],
        [ix2 + 0.1, iy + 0.45, iz - 0.1],
        [ix1 - 0.1, iy + 0.45, iz - 0.1],
      ],
      C.esglesiaMotllura,
      "none",
      0,
      -0.15,
    );
  }
  linia([icx - 4.8, 24, iz - 0.15], [icx, 28.4, iz - 0.15], C.esglesiaMotllura, 3, -0.2);
  linia([icx, 28.4, iz - 0.15], [icx + 4.8, 24, iz - 0.15], C.esglesiaMotllura, 3, -0.2);
  // Rosassa i medallons.
  propi(iz - 0.25 - CAM.z, (k) => {
    const c = projecta([icx, 19.6, iz - 0.2]);
    const r = Math.abs(c[1] - projecta([icx, 22.1, iz - 0.2])[1]);
    const medallons = [ix1 + 2.45, ix2 - 2.45].map((mx) => {
      const cm = projecta([mx, 19.6, iz - 0.2]);
      return {
        cx: r1(cm[0]),
        cy: r1(cm[1]),
        r: r1(Math.abs(cm[1] - projecta([mx, 20.9, iz - 0.2])[1])),
      };
    });
    return (
      <G key={k}>
        <Circle
          cx={r1(c[0])}
          cy={r1(c[1])}
          r={r1(r * 1.12)}
          fill={C.esglesiaOmbra}
          stroke={C.esglesiaMotllura}
          strokeWidth={1.5}
        />
        <Circle cx={r1(c[0])} cy={r1(c[1])} r={r1(r)} fill={C.rosassa} />
        {medallons.map((m, i) => (
          <Circle
            key={i}
            cx={m.cx}
            cy={m.cy}
            r={m.r}
            fill={C.esglesiaOmbra}
            stroke={C.esglesiaMotllura}
            strokeWidth={1.2}
          />
        ))}
      </G>
    );
  });
  const finestral = (cx: number, yb: number, w: number, h: number, z: number, fill: string) =>
    poligon(
      [
        [cx - w / 2, yb, z],
        [cx + w / 2, yb, z],
        [cx + w / 2, yb + h * 0.72, z],
        [cx, yb + h, z],
        [cx - w / 2, yb + h * 0.72, z],
      ],
      fill,
      C.esglesiaOmbra,
      0.7,
      -0.22,
    );
  for (const gx of [-3.0, -0.7, 1.6, 3.9]) finestral(gx, 10.6, 1.35, 3.9, iz - 0.15, C.vidre);
  for (const lx of [ix1 + 2.45, ix2 - 2.45]) {
    finestral(lx, 11, 0.85, 3.3, iz - 0.15, C.vidre);
    finestral(lx, 3, 0.85, 3.3, iz - 0.15, C.vidre);
  }
  finestral(icx, 1.1, 5.2, 7.2, iz - 0.14, C.esglesiaOmbra);
  finestral(icx, 1.1, 3.1, 5.2, iz - 0.22, C.fusta);

  // Replà de davant de l'església, carpes i arbre.
  caixa(-11, 11.5, 0, 1.15, 50.5, 57, {
    davant: C.pedraMitja,
    dalt: C.pedraClara,
  });
  caixa(-10.8, -1.8, 1.15, 2.0, 50.5, 51.0, {
    davant: C.pedra,
    dalt: C.pedraClara,
  });
  caixa(2.8, 11.3, 1.15, 2.0, 50.5, 51.0, {
    davant: C.pedra,
    dalt: C.pedraClara,
  });
  for (const cx of [-7.8, -4.1]) {
    poligon(
      [
        [cx - 1.85, 2.2, 45.65],
        [cx + 1.85, 2.2, 45.65],
        [cx, 3.5, 47.5],
      ],
      C.carpa,
    );
    poligon(
      [
        [cx + 1.85, 2.2, 45.65],
        [cx + 1.85, 2.2, 49.35],
        [cx, 3.5, 47.5],
      ],
      C.carpaOmbra,
    );
  }
  propi(52 - CAM.z, (k) => {
    const b = projecta([10.5, 0, 52]);
    const h = Math.abs(b[1] - projecta([10.5, 9.5, 52])[1]);
    return (
      <G key={k}>
        <Rect x={r1(b[0] - 4)} y={r1(b[1] - h * 0.45)} width={8} height={r1(h * 0.45)} fill={C.tronc} />
        <Circle cx={r1(b[0])} cy={r1(b[1] - h * 0.6)} r={r1(h * 0.34)} fill={C.arbreFosc} />
        <Circle cx={r1(b[0] + h * 0.18)} cy={r1(b[1] - h * 0.55)} r={r1(h * 0.24)} fill={C.arbreClar} />
      </G>
    );
  });

  // Edificis de l'esquerra i graderia.
  caixa(-11.5, -9.5, 0, 20, 56, 62, { davant: C.carrero });
  caixa(-14.5, -11.5, 0, 22, 48, 56, { davant: C.mao, dreta: C.maoCostat });
  caixa(-15.5, -12.0, 0, 23.5, 38, 48, { davant: C.groc, dreta: C.grocCostat });
  poligon(
    [
      [-12, 3.6, 39],
      [-12, 3.6, 46.5],
      [-10.8, 2.7, 46.5],
      [-10.8, 2.7, 39],
    ],
    C.tendal,
  );
  caixa(-16.5, -12.5, 0, 20.5, 28, 38, { davant: C.beix, dreta: C.beixCostat });
  caixa(-16.5, -13.5, 20.5, 24.5, 28.5, 37.5, {
    davant: C.pedra,
    dreta: C.pedraFosca,
  });
  caixa(-18.0, -13.2, 0, 27, 16, 28, { davant: C.pedraClara, dreta: C.pedraMitja }, 18);
  for (let i = 0; i < 10; i++) {
    const yBaix = i * 0.42;
    const yDalt = (i + 1) * 0.42;
    const zDavant = 21.5 + i * 0.85;
    const zDarrere = zDavant + 0.85;
    const xDreta = -2.2 - i * 0.72;
    poligon(
      [
        [-15.5, yBaix, zDavant],
        [xDreta, yBaix, zDavant],
        [xDreta, yDalt, zDavant],
        [-15.5, yDalt, zDavant],
      ],
      C.pedraMitja,
    );
    poligon(
      [
        [xDreta, 0, zDavant],
        [xDreta, 0, zDarrere],
        [xDreta, yDalt, zDarrere],
        [xDreta, yDalt, zDavant],
      ],
      C.pedraMoltFosca,
    );
    terrat(
      [
        [-15.5, yDalt, zDavant],
        [xDreta, yDalt, zDavant],
        [xDreta, yDalt, zDarrere],
        [-15.5, yDalt, zDarrere],
      ],
      yDalt,
      C.pedraClara,
    );
  }
  for (const bx of [-9.4, -7.2]) linia([bx, 1.05, 21.7], [bx, 5.2, 30.0], C.ferro, 2.4, -12);

  // Dreta: torre blanca, bloc amb el bar de la Carme sota l'escala i escala mecànica coberta.
  caixa(13.8, 23, 0, 21.5, 44, 54, {
    davant: C.blanc,
    esquerra: C.blancCostat,
  });
  poligon(
    [
      [13.4, 21.5, 43.6],
      [23.4, 21.5, 43.6],
      [18.4, 24.4, 49],
    ],
    C.teula,
  );
  caixa(13.5, 21, 0, 5.6, 15, 39, {
    davant: C.pedraMitja,
    esquerra: C.pedra,
    dalt: C.pedraClara,
  });
  poligon(
    [
      [13.46, 0, 19.6],
      [13.46, 0, 23.2],
      [13.46, 2.3, 23.2],
      [13.46, 3.25, 21.4],
      [13.46, 2.3, 19.6],
    ],
    C.carrero,
    C.pedraFosca,
    1,
    -15,
  );
  // Rètol del bar, pintat sobre el pla de la paret perquè en segueixi la perspectiva.
  propi(21.4 - CAM.z - 16, (k) => {
    const p0 = projecta([13.44, 4.55, 23.45]);
    const p1 = projecta([13.44, 4.55, 19.35]);
    const p2 = projecta([13.44, 3.55, 23.45]);
    const p3 = projecta([13.44, 3.55, 19.35]);
    const W = 220;
    const H = 52;
    const matriu = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p2[0] - p0[0]) / H, (p2[1] - p0[1]) / H, p0[0], p0[1]]
      .map((v) => v.toFixed(4))
      .join(" ");
    return (
      <G key={k}>
        <Polygon
          points={[p0, p1, p3, p2].map((q) => `${r1(q[0])},${r1(q[1])}`).join(" ")}
          fill={C.retolFons}
          stroke={C.retolVora}
          strokeWidth={1.6}
        />
        <G transform={`matrix(${matriu})`}>
          <SvgText
            x={W / 2}
            y={H * 0.68}
            textAnchor="middle"
            fill={C.retolText}
            fontSize={tipus.titol2.fontSize}
            fontFamily={tipus.titol2.fontFamily}
          >
            Bar de la Carme
          </SvgText>
        </G>
      </G>
    );
  });
  poligon(
    [
      [13.6, 3.8, 24.5],
      [16.4, 3.8, 24.5],
      [16.4, 7.6, 38.5],
      [13.6, 7.6, 38.5],
    ],
    C.pergola,
    C.pergolaMarc,
    1.4,
    -12,
  );
  poligon(
    [
      [13.6, 2.2, 24.5],
      [13.6, 2.2, 38.5],
      [13.6, 7.6, 38.5],
      [13.6, 3.8, 24.5],
    ],
    C.vidreEnces,
    C.pergolaMarc,
    1.2,
    -12.5,
  );

  // Terrassa del bar.
  for (const [tx, tz] of [
    [5.6, 26.2],
    [8.3, 26.0],
    [10.8, 25.8],
    [6.0, 29.5],
    [8.7, 29.3],
    [11.0, 29.1],
    [6.5, 32.8],
    [9.2, 32.6],
  ]) {
    propi(tz - CAM.z, (k) => {
      const p = projecta([tx, 0, tz]);
      const pt = projecta([tx, 0.76, tz]);
      const rx = Math.max(4, Math.abs(projecta([tx + 0.55, 0.76, tz])[0] - pt[0]));
      return (
        <G key={k}>
          <Line x1={r1(p[0])} y1={r1(p[1])} x2={r1(pt[0])} y2={r1(pt[1])} stroke={C.mobleFosc} strokeWidth={2} />
          <Ellipse
            cx={r1(pt[0])}
            cy={r1(pt[1])}
            rx={r1(rx)}
            ry={r1(rx * 0.42)}
            fill={C.moble}
            stroke={C.mobleFosc}
            strokeWidth={1}
          />
        </G>
      );
    });
  }
  return peces;
}

/** Un punt del recorregut d'un personatge, en metres sobre la plaça; `pausa` en segons. */
interface Parada {
  x: number;
  z: number;
  pausa?: number;
}

interface Passejant {
  id: "veina" | "jove" | "comerciant" | "gran" | "mobilitatReduida";
  alcada: number;
  velocitat: number;
  desfase: number;
  ruta: Parada[];
}

const PASSEJANTS: Passejant[] = [
  {
    id: "veina",
    alcada: 1.68,
    velocitat: 1.45,
    desfase: 2.0,
    ruta: [
      { x: -1.2, z: 21, pausa: 0.8 },
      { x: 2.2, z: 23.5 },
      { x: 1.5, z: 33.5, pausa: 1.2 },
      { x: -3.8, z: 40.5 },
      { x: -7.5, z: 36, pausa: 1 },
      { x: -0.6, z: 25.5 },
    ],
  },
  {
    id: "jove",
    alcada: 1.74,
    velocitat: 1.95,
    desfase: 7.5,
    ruta: [
      { x: -8.2, z: 34.5 },
      { x: -4.0, z: 38.5 },
      { x: 1.2, z: 42.5, pausa: 1.4 },
      { x: -1.4, z: 22 },
      { x: 3.6, z: 18.8 },
      { x: -5.6, z: 33 },
    ],
  },
  {
    id: "comerciant",
    alcada: 1.66,
    velocitat: 1.35,
    desfase: 0.5,
    ruta: [
      { x: 12.0, z: 21.4, pausa: 1.5 },
      { x: 11.4, z: 24.4, pausa: 0.9 },
      { x: 7.4, z: 24.6, pausa: 1.4 },
      { x: 4.5, z: 28.5 },
      { x: 4.6, z: 34, pausa: 1.2 },
      { x: 12.1, z: 24.5 },
    ],
  },
  {
    id: "gran",
    alcada: 1.58,
    velocitat: 0.95,
    desfase: 11.0,
    ruta: [
      { x: 2.8, z: 24.5, pausa: 1.8 },
      { x: 0.2, z: 29, pausa: 1.2 },
      { x: -2.2, z: 32.5, pausa: 2 },
      { x: 3.8, z: 22.8, pausa: 1.5 },
      { x: 0.8, z: 21.2 },
    ],
  },
  {
    id: "mobilitatReduida",
    alcada: 1.32,
    velocitat: 1.25,
    desfase: 4.0,
    ruta: [
      { x: -2.4, z: 17.6, pausa: 0.9 },
      { x: 4.5, z: 17.8 },
      { x: 8.6, z: 20.5, pausa: 1.3 },
      { x: 2.8, z: 31.5, pausa: 1.6 },
      { x: -1.4, z: 30.8 },
      { x: -0.8, z: 20.2 },
    ],
  },
];

/** Profunditats entre les quals caminen els personatges: les peces d'aquest tram es repinten amb ells. */
const Z_MIN = Math.min(...PASSEJANTS.flatMap((p) => p.ruta.map((r) => r.z))) - CAM.z - 1;
const Z_MAX = Math.max(...PASSEJANTS.flatMap((p) => p.ruta.map((r) => r.z))) - CAM.z + 1;

/** On és un personatge en un instant: camina d'una parada a la següent i s'hi espera la pausa. */
function posicio(ruta: Parada[], temps: number, velocitat: number) {
  const trams = ruta.map((a, i) => {
    const b = ruta[(i + 1) % ruta.length];
    return {
      a,
      b,
      pausa: a.pausa ?? 0,
      camina: Math.max(0.5, Math.hypot(b.x - a.x, b.z - a.z) / velocitat),
    };
  });
  const total = trams.reduce((s, t) => s + t.pausa + t.camina, 0);
  let t = ((temps % total) + total) % total;
  for (const tram of trams) {
    if (t < tram.pausa)
      return {
        x: tram.a.x,
        z: tram.a.z,
        vx: tram.b.x - tram.a.x,
        camina: false,
      };
    t -= tram.pausa;
    if (t < tram.camina) {
      const u = t / tram.camina;
      const suau = u * u * (3 - 2 * u);
      return {
        x: tram.a.x + (tram.b.x - tram.a.x) * suau,
        z: tram.a.z + (tram.b.z - tram.a.z) * suau,
        vx: tram.b.x - tram.a.x,
        camina: true,
      };
    }
    t -= tram.camina;
  }
  return { x: ruta[0].x, z: ruta[0].z, vx: 1, camina: false };
}

/** Ulls i boca sobre el cap (centre a cx, cy): la boca diu com està el personatge. */
function Cara({ cx, cy, estat }: { cx: number; cy: number; estat: EstatAnim }) {
  const boca =
    estat === "content"
      ? `M${cx - 4.5} ${cy + 4} Q${cx} ${cy + 8.5} ${cx + 4.5} ${cy + 4}`
      : estat === "trist"
        ? `M${cx - 4.5} ${cy + 7} Q${cx} ${cy + 2.5} ${cx + 4.5} ${cy + 7}`
        : `M${cx - 3.5} ${cy + 5.5} L${cx + 3.5} ${cy + 5.5}`;
  return (
    <>
      <Circle cx={cx - 4} cy={cy - 1.5} r={1.6} fill={paleta.tinta} />
      <Circle cx={cx + 4} cy={cy - 1.5} r={1.6} fill={paleta.tinta} />
      <Path d={boca} fill="none" stroke={paleta.tinta} strokeWidth={1.8} strokeLinecap="round" />
    </>
  );
}

/** Un personatge dibuixat en unitats de 100 = la seva alçada a escala, amb els peus a l'origen. */
function Figura({ id, pas, estat }: { id: Passejant["id"]; pas: number; estat: EstatAnim }) {
  if (id === "mobilitatReduida") {
    return (
      <>
        <Rect x={-16} y={-62} width={5} height={34} rx={2} fill={paleta.tinta} />
        <Rect x={-16} y={-32} width={28} height={6} rx={2} fill={paleta.tinta} />
        <Rect x={-11} y={-66} width={22} height={34} rx={8} fill={ilustracio.roba.jaqueta} />
        <Circle cx={1} cy={-81} r={13} fill={ilustracio.pell.mobilitatReduida} />
        <Path d="M-12 -83 C-12 -96 14 -96 14 -83 C8 -89 -6 -89 -12 -83 Z" fill={paleta.tinta} />
        <Cara cx={1} cy={-80} estat={estat} />
        <Circle cx={-4} cy={-18} r={17} fill="none" stroke={paleta.tinta} strokeWidth={4.5} />
        <Circle cx={-4} cy={-18} r={11.5} fill="none" stroke={paleta.ocre} strokeWidth={2.2} />
        <Circle cx={14} cy={-6} r={5.5} fill={paleta.tinta} />
      </>
    );
  }
  const cames = (
    <>
      <Rect
        x={-7 + pas * 2.8}
        y={-34}
        width={6}
        height={34}
        rx={3}
        fill={id === "veina" ? paleta.segre : paleta.tintaSuau}
      />
      <Rect x={1 - pas * 2.8} y={-34} width={6} height={34} rx={3} fill={paleta.tinta} />
    </>
  );
  if (id === "veina") {
    return (
      <>
        {cames}
        <Rect x={-12} y={-70} width={24} height={40} rx={9} fill={ilustracio.roba.uniformeInfermera} />
        <Circle cx={0} cy={-84} r={12.5} fill={ilustracio.pell.veina} />
        <Circle cx={-2} cy={-99} r={6.5} fill={ilustracio.cabell.fosc} />
        <Cara cx={0} cy={-84} estat={estat} />
      </>
    );
  }
  if (id === "jove") {
    return (
      <>
        {cames}
        <Rect x={-13} y={-70} width={26} height={38} rx={10} fill={paleta.tinta} />
        <Circle cx={0} cy={-84} r={12.5} fill={ilustracio.pell.jove} />
        <Circle cx={0} cy={-95} r={8} fill={ilustracio.cabell.fosc} />
        <Path d="M-13 -84 C-13 -101 13 -101 13 -84" fill="none" stroke={paleta.alerta} strokeWidth={3} />
        <Cara cx={0} cy={-84} estat={estat} />
      </>
    );
  }
  if (id === "comerciant") {
    return (
      <>
        {cames}
        <Rect x={-12} y={-70} width={24} height={38} rx={9} fill={paleta.tinta} />
        <Path d="M-9 -60 L9 -60 L11 -32 L-11 -32 Z" fill={paleta.pedra} />
        <Circle cx={0} cy={-84} r={12.5} fill={ilustracio.pell.comerciant} />
        <Path
          d="M-13.5 -80 C-16 -94 -9 -101 0 -101 C9 -101 16 -94 13.5 -80 H11 C11 -88 8 -93 3 -94 C0 -91 -6 -92 -10 -87 L-11 -80 Z"
          fill={ilustracio.cabell.castany}
        />
        <Cara cx={0} cy={-84} estat={estat} />
        <Rect x={10} y={-56} width={9} height={10} rx={2} fill={paleta.tinta} />
        <Rect x={11.5} y={-54.5} width={6} height={7} rx={1} fill={paleta.pedraClara} />
      </>
    );
  }
  return (
    <>
      {cames}
      <Rect x={-13} y={-69} width={26} height={38} rx={10} fill={ilustracio.roba.xal} />
      <Circle cx={0} cy={-83} r={12} fill={ilustracio.pell.gran} />
      <Circle cx={-2} cy={-97} r={5.5} fill={ilustracio.cabell.blanc} />
      <Cara cx={0} cy={-83} estat={estat} />
      <Path
        d={`M${12 + pas * 2} -44 L${14 + pas * 3} 0`}
        stroke={ilustracio.objectes.basto}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </>
  );
}

function pecaPassejant(p: Passejant, temps: number, ombra: number, estat: EstatAnim): Peca {
  const s = posicio(p.ruta, temps + p.desfase, p.velocitat);
  const sentit = s.vx >= 0 ? 1 : -1;
  const pas = s.camina ? Math.sin(temps * (p.id === "gran" ? 3.2 : 5.5) + s.x) : 0;
  const bot = s.camina ? Math.abs(pas) * 0.04 : 0;
  const peu = projecta([s.x, 0, s.z]);
  const cap = projecta([s.x, p.alcada * 1.9 + bot, s.z]);
  const u = Math.max(18, Math.abs(peu[1] - cap[1])) / 100;
  return {
    z: s.z - CAM.z,
    el: (
      <G key={p.id}>
        <Ellipse cx={r1(peu[0])} cy={r1(peu[1])} rx={r1(18 * u)} ry={r1(5.5 * u)} fill={paleta.tinta} opacity={ombra} />
        <G transform={`translate(${r1(peu[0])}, ${r1(peu[1])}) scale(${(sentit * u).toFixed(4)}, ${u.toFixed(4)})`}>
          <Figura id={p.id} pas={pas} estat={estat} />
        </G>
      </G>
    ),
  };
}

/** True si el sistema demana reduir el moviment: llavors els personatges es queden quiets. */
function useSenseMoviment(): boolean {
  const [reduir, setReduir] = useState(false);
  useEffect(() => {
    let viu = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => viu && setReduir(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduir);
    return () => {
      viu = false;
      sub.remove();
    };
  }, []);
  return reduir;
}

/** Cada quant es mouen els personatges (uns 20 fotogrames per segon: prou suau i lleuger al mòbil). */
const CADA_FOTOGRAMA = 50;

interface PropsFons {
  /** Satisfacció de cada perfil durant la partida: es veu a la cara dels personatges. Sense, somriuen (la intro). */
  satisfaccio?: Record<string, number>;
}

/** Fons de la plaça amb els personatges passejant, i un vel a sobre per a la llegibilitat. */
export function FonsPlaca({ satisfaccio }: PropsFons) {
  const { colors, esFosc } = useTema();
  const { esAmple } = useDisseny();
  const senseMoviment = useSenseMoviment();
  const C = esFosc ? escenaPlaca.fosc : escenaPlaca.clar;
  const [temps, setTemps] = useState(0);

  useEffect(() => {
    if (senseMoviment) return;
    const inici = Date.now() - temps * 1000;
    const id = setInterval(() => setTemps((Date.now() - inici) / 1000), CADA_FOTOGRAMA);
    return () => clearInterval(id);
    // El temps només serveix per reprendre on s'havia quedat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [senseMoviment]);

  // L'escena fixa es construeix un cop per tema i es parteix en tres trams de profunditat: el del fons i el del
  // davant no es tornen a pintar; el del mig es pinta cada fotograma barrejat amb els personatges.
  const trams = useMemo(() => {
    const peces = construeixEscena(C).sort((a, b) => b.z - a.z);
    return {
      fons: peces.filter((p) => p.z > Z_MAX).map((p) => p.el),
      mig: peces.filter((p) => p.z <= Z_MAX && p.z >= Z_MIN),
      davant: peces.filter((p) => p.z < Z_MIN).map((p) => p.el),
    };
  }, [C]);

  const estatDe = (id: string): EstatAnim =>
    satisfaccio ? estatAnim(satisfaccio[id] ?? SATISFACCIO_INICIAL) : "content";
  const mig = [...trams.mig, ...PASSEJANTS.map((p) => pecaPassejant(p, temps, C.ombraOpacitat, estatDe(p.id)))].sort(
    (a, b) => b.z - a.z,
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={esAmple ? "0 0 1280 854" : "225 15 830 839"}
        preserveAspectRatio="xMidYMid slice"
      >
        <Rect x={0} y={0} width={1280} height={854} fill={C.cel} />
        <Rect x={0} y={CAM.horitzo - 30} width={1280} height={650} fill={C.terra} />
        <Rect x={0} y={CAM.horitzo - 120} width={1280} height={120} fill={C.celHoritzo} opacity={0.45} />
        {trams.fons}
        {mig.map((p) => p.el)}
        {trams.davant}
      </Svg>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: VEL_FONS }]} />
    </View>
  );
}

/** Posa la plaça animada darrere del contingut. El contingut ha de tenir el fons transparent. */
export function AmbPlaca({ children, satisfaccio }: { children: ReactNode } & PropsFons) {
  return (
    <View style={{ flex: 1 }}>
      <FonsPlaca satisfaccio={satisfaccio} />
      {children}
    </View>
  );
}
