import type { AiOutput } from "../src/ai/schema.js";
import type { Indicator, Profile, Weights } from "../src/content/schemas.js";
import type { Impacts } from "../src/engine/index.js";

/**
 * Pesos de l'especificació (descans, accessibilitat, economia, vidaSocial, espaiCuidat). La seguretat
 * hi és a 0 perquè els càlculs dels exemples no canviïn; els pesos reals són a `content/profiles.json`.
 */
export const PESOS = {
  veina: { descans: 3, accessibilitat: 1, economia: 1, vidaSocial: 1, espaiCuidat: 2, seguretat: 0 },
  jove: { descans: 1, accessibilitat: 1, economia: 1, vidaSocial: 3, espaiCuidat: 1, seguretat: 0 },
  comerciant: { descans: 1, accessibilitat: 1, economia: 3, vidaSocial: 2, espaiCuidat: 2, seguretat: 0 },
  gran: { descans: 3, accessibilitat: 2, economia: 0, vidaSocial: 1, espaiCuidat: 2, seguretat: 0 },
  mobilitatReduida: { descans: 1, accessibilitat: 3, economia: 0, vidaSocial: 1, espaiCuidat: 2, seguretat: 0 },
} satisfies Record<string, Weights>;

export type ProfileId = keyof typeof PESOS;
export const PROFILE_IDS = Object.keys(PESOS) as ProfileId[];

export const PROFILES: Profile[] = PROFILE_IDS.map((id) => ({
  id,
  rol: `Rol ${id}`,
  nom: `Nom ${id}`,
  edat: 40,
  emoji: "🙂",
  descripcio: `Descripció de ${id}`,
  necessitats: ["Una necessitat"],
  molesties: ["Una molèstia"],
  horaris: "Tot el dia",
  toDeVeu: "Neutre",
  pesos: { ...PESOS[id] },
  reaccioReserva: `Reserva de ${id}`,
}));

export const INDICATORS: Indicator[] = [
  ...(["descans", "accessibilitat", "economia", "vidaSocial", "espaiCuidat"] as const).map(
    (id): Indicator => ({
      id,
      nom: id,
      emoji: "·",
      descripcio: id,
      valorInicial: 50,
      origen: "impactes",
    }),
  ),
  {
    id: "convivencia",
    nom: "Convivència",
    emoji: "🤝",
    descripcio: "convivència",
    valorInicial: 50,
    origen: "calculat",
  },
];

/** Impactes de l'exemple 1 del prompt: totes les terrasses tanquen a les 22 h. */
export const EXAMPLE_IMPACTS: Impacts = {
  descans: 2,
  accessibilitat: 1,
  economia: -2,
  vidaSocial: -2,
  espaiCuidat: 1,
  seguretat: 0,
};

/** Ajustos de l'exemple 1: la comerciant hi perd un matís (−1) i la persona gran hi guanya (+1). */
export const EXAMPLE_AJUSTOS: Record<ProfileId, number> = {
  veina: 0,
  jove: 0,
  comerciant: -1,
  gran: 1,
  mobilitatReduida: 0,
};

/** Una sortida de la IA vàlida, basada en l'exemple 1 del prompt. */
export function exampleOutput(overrides: Partial<AiOutput> = {}): AiOutput {
  return {
    interpretacio: "Proposa tancar les terrasses a les 22 h.",
    valida: true,
    consequencia: "La plaça queda en silenci aviat i els bars facturen menys.",
    impactes: { ...EXAMPLE_IMPACTS },
    reaccions: PROFILE_IDS.map((perfil) => ({
      perfil,
      opinio: `Opinió de ${perfil}.`,
      ajust: EXAMPLE_AJUSTOS[perfil],
      motiu: `Motiu de ${perfil}.`,
    })),
    ...overrides,
  };
}
