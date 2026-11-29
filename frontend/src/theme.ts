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
  /** Fons i text dels botons d'opció de cada situació. */
  opcio: string;
  opcioText: string;
  /** Icona d'un indicador per sota del llindar d'alerta. */
  alerta: string;
  /** Vel fosc sobre la pantalla quan s'obre un panell. */
  velo: string;
}

export const temaClar: ColorsTema = {
  // Suavitzat: un crema una mica més fosc que el blanc i marró fosc en lloc de negre.
  background: "#EBE0CA",
  card: "#F2E9D8",
  text: "#3A302A",
  textMuted: "#665850",
  accent: paleta.teulaFosca,
  accentSoft: "#F3DCCB",
  accentText: "#F2E9D8",
  border: "#CDBB98",
  error: paleta.alerta,
  positive: "#24643A",
  negative: paleta.alerta,
  neutral: "#665850",
  warningBackground: "#F6E3B5",
  warningText: "#6B4410",
  track: "#DED0B3",
  ink: "#3A302A",
  surInk: "#F2E9D8",
  opcio: "#3A302A",
  opcioText: "#F2E9D8",
  alerta: paleta.alerta,
  velo: "rgba(58, 48, 42, 0.5)",
};

/** Mode fosc: una nit a Lleida. Fons de tinta càlida i text de pedra; els colors vius, més clars per contrastar. */
export const temaFosc: ColorsTema = {
  // Suavitzat: un marró una mica més clar que el negre i crema apagat en lloc de blanc.
  background: "#342E28",
  card: "#3F3832",
  text: "#E9DFCC",
  textMuted: "#BFB09C",
  accent: "#E3967A",
  accentSoft: "#4F362D",
  accentText: "#342E28",
  border: "#635749",
  error: "#F0907A",
  positive: "#7CCB93",
  negative: "#F0907A",
  neutral: "#BFB09C",
  warningBackground: "#4F3F22",
  warningText: "#F6D58C",
  track: "#4A423A",
  ink: "#E5D6B8",
  surInk: "#342E28",
  // Els botons d'opció són foscos amb vora clara, no blocs clars.
  opcio: "#3F3832",
  opcioText: "#E9DFCC",
  alerta: "#F0907A",
  velo: "rgba(0, 0, 0, 0.55)",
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
  /** Text principal a l'ordinador (intro, rol dels personatges). */
  cosMoltGran: { fontFamily: fonts.text, fontSize: 22, lineHeight: 31 },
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

/** Colors del fons animat de la Plaça de Sant Joan (FonsPlaca), de dia i de nit. */
export interface ColorsEscena {
  cel: string;
  celHoritzo: string;
  terra: string;
  terraLinia: string;
  pedraClara: string;
  pedra: string;
  pedraMitja: string;
  pedraFosca: string;
  pedraMoltFosca: string;
  esglesia: string;
  esglesiaOmbra: string;
  esglesiaMotllura: string;
  fusta: string;
  vidre: string;
  vidreEnces: string;
  rosassa: string;
  beix: string;
  beixCostat: string;
  groc: string;
  grocCostat: string;
  mao: string;
  maoCostat: string;
  blanc: string;
  blancCostat: string;
  teula: string;
  tendal: string;
  ferro: string;
  carrero: string;
  carpa: string;
  carpaOmbra: string;
  arbreClar: string;
  arbreFosc: string;
  tronc: string;
  pergola: string;
  pergolaMarc: string;
  moble: string;
  mobleFosc: string;
  retolFons: string;
  retolVora: string;
  retolText: string;
  /** Opacitat de l'ombra dels personatges a terra. */
  ombraOpacitat: number;
}

export const escenaPlaca: { clar: ColorsEscena; fosc: ColorsEscena } = {
  clar: {
    cel: "#5E8FA6",
    celHoritzo: "#87AFC1",
    terra: paleta.pedra,
    terraLinia: "#D7C6A5",
    pedraClara: paleta.pedraClara,
    pedra: paleta.pedra,
    pedraMitja: paleta.pedraFosca,
    pedraFosca: "#C7B594",
    pedraMoltFosca: "#9C896D",
    esglesia: "#E8D3AD",
    esglesiaOmbra: "#C8AE82",
    esglesiaMotllura: "#F3E4C6",
    fusta: "#6B432E",
    vidre: "#2E3A42",
    vidreEnces: "#42525C",
    rosassa: "#313C44",
    beix: "#E4D3B6",
    beixCostat: "#C8B596",
    groc: "#DFB86B",
    grocCostat: "#C09649",
    mao: paleta.teula,
    maoCostat: paleta.teulaFosca,
    blanc: paleta.pedraClara,
    blancCostat: "#DDD4C2",
    teula: paleta.teula,
    tendal: paleta.alerta,
    ferro: paleta.tinta,
    carrero: paleta.tinta,
    carpa: paleta.pedraClara,
    carpaOmbra: "#DFD7C5",
    arbreClar: paleta.horta,
    arbreFosc: paleta.alzina,
    tronc: paleta.tintaSuau,
    pergola: "#465863",
    pergolaMarc: paleta.tinta,
    moble: "#7B7772",
    mobleFosc: "#55514D",
    retolFons: "#3A302A",
    retolVora: paleta.ocre,
    retolText: paleta.pedraClara,
    ombraOpacitat: 0.16,
  },
  fosc: {
    cel: "#1E272E",
    celHoritzo: "#26323B",
    terra: "#3D352E",
    terraLinia: "#4D433B",
    pedraClara: "#6E6052",
    pedra: "#5A4E42",
    pedraMitja: "#4A4036",
    pedraFosca: "#3B322B",
    pedraMoltFosca: "#2A231E",
    esglesia: "#695846",
    esglesiaOmbra: "#4D4033",
    esglesiaMotllura: "#7D6A54",
    fusta: "#3D261A",
    vidre: "#F6D58C",
    vidreEnces: "#E8B65A",
    rosassa: "#F6D58C",
    beix: "#5E5144",
    beixCostat: "#493F35",
    groc: "#6E5839",
    grocCostat: "#54432B",
    mao: "#6D3528",
    maoCostat: "#4E241B",
    blanc: "#6D665C",
    blancCostat: "#534D45",
    teula: "#5C2E24",
    tendal: "#7A3224",
    ferro: "#231D19",
    carrero: "#181412",
    carpa: "#8F8575",
    carpaOmbra: "#6B6357",
    arbreClar: "#344A39",
    arbreFosc: "#243628",
    tronc: paleta.tinta,
    pergola: "#394852",
    pergolaMarc: "#231D19",
    moble: "#544F4A",
    mobleFosc: "#383430",
    retolFons: "#261F1B",
    retolVora: "#F6D58C",
    retolText: "#F6D58C",
    ombraOpacitat: 0.32,
  },
};

/** Opacitat del vel del color de fons de l'app sobre el fons animat, perquè el text es llegeixi bé. */
export const VEL_FONS = 0.72;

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
