/**
 * Estil de La Plaça: colors de Lleida (pedra de la Seu Vella, ocre de la Plana, teula, Segre i horta),
 * il·lustració plana i tipografia Alegreya. Prototip a l'artifact «La Plaça — estil visual».
 */

/** Paleta base. */
export const paleta = {
  pedra: "#F1E7D3",
  pedraClara: "#FBF6EA",
  pedraFosca: "#E5D6B8",
  tinta: "#2B2420",
  tintaSuau: "#5E5148",
  ocre: "#C8913F",
  teula: "#B4553C",
  teulaFosca: "#8E3A28",
  segre: "#34586A",
  horta: "#7A8A3E",
  alzina: "#3F6B5A",
  verd: "#2F7A45",
  alerta: "#A8432F",
} as const;

/** Colors de la interfície per funció. Hi ha un joc per al mode clar i un per al fosc. */
export interface ColorsTema {
  background: string;
  card: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  /** Text sobre un fons de color `accent`. */
  accentText: string;
  border: string;
  error: string;
  /** Canvis a l'alça i a la baixa. Sempre van amb signe i fletxa, no només amb color. */
  positive: string;
  negative: string;
  neutral: string;
  warningBackground: string;
  warningText: string;
  track: string;
  /** Color de contrast fort: vores, icones plenes i fons dels botons d'opció. */
  ink: string;
  /** Text sobre un fons de color `ink`. */
  surInk: string;
  /** Icona d'un indicador per sota del llindar d'alerta. */
  alerta: string;
  /** Vel fosc sobre la pantalla quan s'obre un panell. */
  velo: string;
}

export const temaClar: ColorsTema = {
  background: paleta.pedra,
  card: paleta.pedraClara,
  text: paleta.tinta,
  textMuted: paleta.tintaSuau,
  accent: paleta.teulaFosca,
  accentSoft: "#F3DCCB",
  accentText: paleta.pedraClara,
  border: "#D9C7A4",
  error: paleta.alerta,
  positive: paleta.verd,
  negative: paleta.alerta,
  neutral: paleta.tintaSuau,
  warningBackground: "#F6E3B5",
  warningText: "#6B4410",
  track: paleta.pedraFosca,
  ink: paleta.tinta,
  surInk: paleta.pedraClara,
  alerta: paleta.alerta,
  velo: "rgba(43, 36, 32, 0.5)",
};

/** Mode fosc: una nit a Lleida. Fons de tinta càlida i text de pedra; els colors vius, més clars per contrastar. */
export const temaFosc: ColorsTema = {
  background: "#1C1815",
  card: "#28221E",
  text: paleta.pedra,
  textMuted: "#C4B6A2",
  accent: "#E3967A",
  accentSoft: "#4A2E26",
  accentText: "#1C1815",
  border: "#4A4038",
  error: "#F0907A",
  positive: "#7CCB93",
  negative: "#F0907A",
  neutral: "#C4B6A2",
  warningBackground: "#4A3A1C",
  warningText: "#F6D58C",
  track: "#352D27",
  ink: paleta.pedra,
  surInk: "#1C1815",
  alerta: "#F0907A",
  velo: "rgba(0, 0, 0, 0.6)",
};

/** Famílies carregades a App.tsx amb expo-font. Amb una família personalitzada no es fa servir fontWeight. */
export const fonts = {
  titol: "AlegreyaSC_700Bold",
  titolMitja: "AlegreyaSC_500Medium",
  text: "AlegreyaSans_400Regular",
  textCursiva: "AlegreyaSans_400Regular_Italic",
  textMitja: "AlegreyaSans_500Medium",
  textNegreta: "AlegreyaSans_700Bold",
} as const;

/**
 * Colors de les il·lustracions (retrats dels perfils i logo), agrupats pel que pinten.
 * Els components de dibuix només fan servir aquests noms, mai colors escrits a mà.
 */
export const ilustracio = {
  /** To de pell de cada perfil. */
  pell: {
    veina: "#E2B48F",
    jove: "#C98E63",
    comerciant: "#EBC3A0",
    gran: "#F0CFB2",
    mobilitatReduida: "#A8734F",
  },
  /** Ombres i colors sobre la pell. */
  rostre: {
    ulleres: "#B9825F",
    galtes: "#D98C6A",
    galtesGran: "#E0A38A",
    boca: "#7A3B2E",
    bocaJove: "#6B3424",
  },
  cabell: {
    fosc: "#3B2A22",
    castany: "#5A3A2C",
    blanc: "#E9E3D8",
  },
  roba: {
    uniformeInfermera: "#8DB7AE",
    caputxa: "#4A403A",
    butxacaDavantal: "#D9C7A4",
    xal: "#6E3B2E",
    xalClar: "#8E5040",
    jaqueta: "#2E4A5C",
  },
  objectes: {
    cafe: "#5A3A2C",
    basto: "#8A8580",
  },
  pastanaga: {
    base: "#D9772E",
    fosca: "#B85E1F",
  },
} as const;

/**
 * Escala tipogràfica. Cada estil porta la família, la mida i l'interlineat, i s'aplica amb
 * `...tipus.cos` dins dels estils. Els components no escriuen mides de lletra a mà.
 */
export const tipus = {
  /** Títol de la portada. */
  portada: { fontFamily: fonts.titol, fontSize: 64, lineHeight: 70 },
  /** Títols molt grans: nom de l'equip, convivència final, títol de la llista de perfils. */
  display: { fontFamily: fonts.titol, fontSize: 36, lineHeight: 40 },
  /** Títol principal d'una pantalla. */
  titol1: { fontFamily: fonts.titol, fontSize: 30, lineHeight: 34 },
  /** Títols de secció i noms destacats. */
  titol2: { fontFamily: fonts.titol, fontSize: 24, lineHeight: 28 },
  /** Títols petits: noms de personatge, títols de fila. */
  titol3: { fontFamily: fonts.titol, fontSize: 20, lineHeight: 24 },
  /** Subtítol en versaletes. */
  subtitol: { fontFamily: fonts.titolMitja, fontSize: 22, lineHeight: 28 },
  /** Etiqueta en versaletes (categoria, «Necessita», torn…). */
  etiqueta: { fontFamily: fonts.titolMitja, fontSize: 15, lineHeight: 20 },
  /** Etiqueta en versaletes i negreta. */
  etiquetaForta: { fontFamily: fonts.titol, fontSize: 15, lineHeight: 20 },
  /** Text principal llarg: context de la situació, conseqüència, intro. */
  cosGran: { fontFamily: fonts.text, fontSize: 18, lineHeight: 25 },
  cos: { fontFamily: fonts.text, fontSize: 17, lineHeight: 24 },
  cosCursiva: { fontFamily: fonts.textCursiva, fontSize: 17, lineHeight: 24 },
  cosNegreta: { fontFamily: fonts.textNegreta, fontSize: 17, lineHeight: 24 },
  petit: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21 },
  petitCursiva: { fontFamily: fonts.textCursiva, fontSize: 15, lineHeight: 21 },
  petitNegreta: { fontFamily: fonts.textNegreta, fontSize: 15, lineHeight: 21 },
  /** Text mínim: noms sota les icones, rols, notes. */
  minim: { fontFamily: fonts.text, fontSize: 13, lineHeight: 16 },
  minimNegreta: { fontFamily: fonts.textNegreta, fontSize: 13, lineHeight: 16 },
  /** Xifres destacades (+25, 60%). */
  xifra: { fontFamily: fonts.textNegreta, fontSize: 18, lineHeight: 24 },
} as const;

/** Color de fons del retrat de cada perfil. */
export const colorPerfil: Record<string, string> = {
  veina: paleta.segre,
  jove: paleta.horta,
  comerciant: paleta.teula,
  gran: paleta.ocre,
  mobilitatReduida: paleta.alzina,
};

/** Un indicador per sota d'aquest valor s'omple en color d'alerta. */
export const LLINDAR_ALERTA = 25;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
} as const;

export const MAX_CONTENT_WIDTH = 640;
export const MIN_TOUCH_TARGET = 48;
