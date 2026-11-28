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

export const colors = {
  background: paleta.pedra,
  card: paleta.pedraClara,
  text: paleta.tinta,
  textMuted: paleta.tintaSuau,
  accent: paleta.teulaFosca,
  accentSoft: "#F3DCCB",
  accentText: paleta.pedraClara,
  border: "#D9C7A4",
  error: paleta.alerta,
  /** Canvis a l'alça i a la baixa. Sempre van amb signe i fletxa, no només amb color. */
  positive: paleta.verd,
  negative: paleta.alerta,
  neutral: paleta.tintaSuau,
  warningBackground: "#F6E3B5",
  warningText: "#6B4410",
  track: paleta.pedraFosca,
  /** Fons dels botons d'opció i icones plenes. */
  ink: paleta.tinta,
  /** Icona d'un indicador per sota del llindar d'alerta. */
  alerta: paleta.alerta,
} as const;

/** Famílies carregades a App.tsx amb expo-font. Amb una família personalitzada no es fa servir fontWeight. */
export const fonts = {
  titol: "AlegreyaSC_700Bold",
  titolMitja: "AlegreyaSC_500Medium",
  text: "AlegreyaSans_400Regular",
  textCursiva: "AlegreyaSans_400Regular_Italic",
  textMitja: "AlegreyaSans_500Medium",
  textNegreta: "AlegreyaSans_700Bold",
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
