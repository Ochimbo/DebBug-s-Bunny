/**
 * Resposta de reserva viva: quan la IA no respon, la partida continua amb els números de l'arbre,
 * i aquí s'escriu sense IA què en pensa cada perfil a partir del que li ha passat de veritat
 * (el canvi de satisfacció i l'indicador que més li ha pesat). Determinista: el mateix resultat
 * dona sempre el mateix text.
 */
import type { ImpactIndicatorId, Profile } from "../content/schemas.js";
import { IMPACT_INDICATOR_IDS } from "../content/schemas.js";
import { NEUTRAL_CHANGE, POINTS_PER_IMPACT } from "../engine/constants.js";
import type { Impacts, ProfileOutcome } from "../engine/index.js";
import type { AiOutput } from "./schema.js";

/** Per sota d'aquest canvi (en valor absolut), el perfil ho viu com «ni fu ni fa». */
export const LLINDAR_NEUTRE = NEUTRAL_CHANGE;
/** A partir d'aquest canvi, la reacció és forta. */
export const LLINDAR_FORT = 15;

/** Com es diu cada indicador dins d'una frase (amb l'article). */
export const INDICADOR_EN_FRASE: Record<ImpactIndicatorId, string> = {
  descans: "el descans",
  accessibilitat: "l'accessibilitat",
  economia: "l'economia del barri",
  vidaSocial: "la vida a la plaça",
  espaiCuidat: "la cura de la plaça",
  seguretat: "la sensació de seguretat",
};

export const MOTIU_RESERVA = "Reacció calculada sense IA, a partir dels indicadors i de la fitxa del perfil.";

type Reaccio = AiOutput["reaccions"][number];

/** L'indicador que més ha pesat per a aquest perfil en la direcció del canvi (o `null`). */
export function indicadorDecisiu(
  pesos: Profile["pesos"],
  impactes: Impacts,
  signe: 1 | -1,
): ImpactIndicatorId | null {
  let millor: ImpactIndicatorId | null = null;
  let maxim = 0;
  for (const id of IMPACT_INDICATOR_IDS) {
    const aportacio = pesos[id] * impactes[id] * signe;
    if (aportacio > maxim) {
      maxim = aportacio;
      millor = id;
    }
  }
  return millor;
}

export const MOTIU_OBLIT_BAIXA = "el que havia guanyat abans es va oblidant";
export const MOTIU_OBLIT_PUJA = "el que l'havia molestat abans es va oblidant";

/**
 * Per què canvia la satisfacció d'un perfil, en poques paraules, perquè la IA (o la reserva) parli en
 * el mateix sentit que el número de la targeta (`canvi`, oblit inclòs): l'indicador decisiu, l'impacte
 * directe de la mesura, que les altres opcions li anaven millor (o pitjor) o, si la decisió gairebé no
 * el mou, que el que va passar abans es va oblidant.
 */
export function motiuDelCanvi(profile: Profile, outcome: ProfileOutcome, impactes: Impacts): string {
  const { canvi, total, perPesos, perDirecte } = outcome;
  if (Math.abs(canvi) < LLINDAR_NEUTRE) return "gairebé no li canvia res";
  const signe = canvi > 0 ? 1 : -1;
  // El canvi ve de l'oblit, no de la decisió: la decisió és petita o va en sentit contrari.
  if (Math.abs(total) < LLINDAR_NEUTRE || Math.sign(total) !== signe) {
    return signe > 0 ? MOTIU_OBLIT_PUJA : MOTIU_OBLIT_BAIXA;
  }
  if (Math.abs(perDirecte) > Math.abs(perPesos)) {
    return signe > 0 ? "la mesura el beneficia directament" : "la mesura el perjudica directament";
  }
  // Sense la referència (la mitjana de les opcions), què li farien els indicadors?
  const absolut = IMPACT_INDICATOR_IDS.reduce((s, id) => s + profile.pesos[id] * impactes[id], 0) * POINTS_PER_IMPACT;
  const indicador = indicadorDecisiu(profile.pesos, impactes, signe);
  if (!indicador || Math.sign(absolut) !== signe || Math.abs(absolut) < LLINDAR_NEUTRE) {
    return signe > 0 ? "li va millor que les altres opcions" : "les altres opcions li anaven millor";
  }
  return `${signe > 0 ? "hi guanya" : "hi perd"} ${INDICADOR_EN_FRASE[indicador]}`;
}

/** Frase de reserva d'un perfil: el sentit i la força surten del canvi; el motiu, de l'indicador. */
export function opinioDeReserva(profile: Profile, outcome: ProfileOutcome, impactes: Impacts): string {
  const { canvi, perPesos, perDirecte } = outcome;
  if (Math.abs(canvi) < LLINDAR_NEUTRE) return "Ni fu ni fa: per a mi, això no canvia gaire res.";

  const signe = canvi > 0 ? 1 : -1;
  // El mateix motiu que rep la IA (motiuDelCanvi), perquè la reserva i la IA expliquin igual el canvi.
  const motiu = motiuDelCanvi(profile, outcome, impactes);
  if (motiu === MOTIU_OBLIT_BAIXA) return "Res de nou, però el que havíem guanyat abans ja no es nota tant.";
  if (motiu === MOTIU_OBLIT_PUJA) return "Res de nou, però el que em va molestar abans ja no pesa tant.";
  if (Math.abs(perDirecte) > Math.abs(perPesos)) {
    return signe > 0
      ? "Aquesta mesura sí que pensa en gent com jo."
      : "Aquesta mesura no pensa gaire en gent com jo.";
  }
  if (motiu === "les altres opcions li anaven millor") {
    return "M'esperava una altra mesura: alguna de les altres em convenia més.";
  }
  if (motiu === "li va millor que les altres opcions") {
    return "De les opcions que hi havia, aquesta és la que més em convé.";
  }
  const indicador = indicadorDecisiu(profile.pesos, impactes, signe);
  if (!indicador) return "Aquesta mesura no pensa gaire en gent com jo.";

  const que = INDICADOR_EN_FRASE[indicador];
  const fort = Math.abs(canvi) >= LLINDAR_FORT;
  if (signe > 0) {
    return fort ? `Això em va molt bé: hi guanya ${que}, que per a mi és clau.` : `M'agrada: hi surt guanyant ${que}.`;
  }
  return fort
    ? `Això em perjudica: empitjora ${que}, que és el que més em preocupa.`
    : `No em convenç: hi surt perdent ${que}, i per a mi compta.`;
}

/** Reaccions de reserva de tots els perfils, en l'ordre del resultat del motor. */
export function reaccionsDeReserva(
  perfils: readonly Profile[],
  satisfaccio: readonly ProfileOutcome[],
  impactes: Impacts,
): Reaccio[] {
  const perId = new Map(perfils.map((p) => [p.id, p]));
  return satisfaccio.flatMap((outcome) => {
    const profile = perId.get(outcome.perfil);
    if (!profile) return [];
    return [{ perfil: outcome.perfil, opinio: opinioDeReserva(profile, outcome, impactes), ajust: 0, motiu: MOTIU_RESERVA }];
  });
}
