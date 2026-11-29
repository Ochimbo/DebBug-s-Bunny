/**
 * Resposta de reserva viva: quan la IA no respon, la partida continua amb els números de l'arbre,
 * i aquí s'escriu sense IA què en pensa cada perfil a partir del que li ha passat de veritat
 * (el canvi de satisfacció i l'indicador que més li ha pesat). Determinista: el mateix resultat
 * dona sempre el mateix text.
 */
import type { ImpactIndicatorId, Profile } from "../content/schemas.js";
import { IMPACT_INDICATOR_IDS } from "../content/schemas.js";
import type { Impacts, ProfileOutcome } from "../engine/index.js";
import type { AiOutput } from "./schema.js";

/** Per sota d'aquest canvi (en valor absolut), el perfil ho viu com «ni fu ni fa». */
export const LLINDAR_NEUTRE = 5;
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

/** Frase de reserva d'un perfil: el sentit i la força surten del canvi; el motiu, de l'indicador. */
export function opinioDeReserva(profile: Profile, outcome: ProfileOutcome, impactes: Impacts): string {
  const { total, perPesos, perDirecte } = outcome;
  if (Math.abs(total) < LLINDAR_NEUTRE) return "Ni fu ni fa: per a mi, això no canvia gaire res.";

  const signe = total > 0 ? 1 : -1;
  const pesaMesElDirecte = Math.abs(perDirecte) > Math.abs(perPesos);
  const indicador = indicadorDecisiu(profile.pesos, impactes, signe);
  if (pesaMesElDirecte || !indicador) {
    return signe > 0
      ? "Aquesta mesura sí que pensa en gent com jo."
      : "Aquesta mesura no pensa gaire en gent com jo.";
  }

  const que = INDICADOR_EN_FRASE[indicador];
  const fort = Math.abs(total) >= LLINDAR_FORT;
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
