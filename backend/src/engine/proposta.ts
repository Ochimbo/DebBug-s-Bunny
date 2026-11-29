/**
 * Proposta del jugador («✍️ La teva proposta»): la IA en genera una opció nova amb el mateix format
 * que les de l'arbre, i aquí el codi la verifica abans de jugar-la. Tot són funcions pures.
 */
import { z } from "zod";
import { impactesBaseSchema, type OpcioArbre, type SituacioArbre } from "../content/arbre.js";
import { IMPACT_INDICATOR_IDS, type ImpactIndicatorId } from "../content/schemas.js";
import { MAX_IMPACT } from "./constants.js";
import type { Impacts } from "./index.js";

/** Id de l'opció generada dins de l'historial i del motor. */
export const PROPOSTA_OPCIO_ID = "P";
export const MIN_PROPOSTA = 10;
export const MAX_PROPOSTA = 280;
export const VIABILITATS = ["alta", "mitjana", "baixa"] as const;
/**
 * Per què una proposta no compta. `ofensiva` i `manipulacio` bloquegen la proposta lliure en aquella
 * situació; `delegacio` i `foraDeTema` deixen tornar-ho a provar.
 */
export const TIPUS_INVALIDACIO = ["ofensiva", "manipulacio", "delegacio", "foraDeTema"] as const;
export type TipusInvalidacio = (typeof TIPUS_INVALIDACIO)[number];

const text = (max: number) => z.string().trim().min(1).max(max);
const justificacioShape = Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, text(300)])) as Record<
  ImpactIndicatorId,
  ReturnType<typeof text>
>;

/**
 * Sortida de la IA: els camps d'una opció (text, etiquetes, impactes base amb el mateix esquema que
 * l'arbre, conseqüència) i els extres de la proposta.
 */
export const propostaIaSchema = z.object({
  text: text(200),
  etiquetes: z.array(z.string().trim().min(1)),
  impactesBase: impactesBaseSchema,
  consequencia: text(500),
  interpretacio: text(300),
  valida: z.boolean(),
  /** `null` si és vàlida. El motiu és una frase respectuosa que no repeteix el text. */
  invalidacio: z.object({ tipus: z.enum(TIPUS_INVALIDACIO), motiu: text(300) }).nullable(),
  viabilitat: z.enum(VIABILITATS),
  motiuViabilitat: text(300),
  justificacio: z.strictObject(justificacioShape),
});
export type PropostaIa = z.infer<typeof propostaIaSchema>;

export interface PropostaVerificada extends Omit<PropostaIa, "impactesBase"> {
  /** Impactes finals, ja limitats i corregits. */
  impactesBase: Impacts;
  /** Etiquetes que no són a actuacions.json (s'han descartat). */
  etiquetesDescartades: string[];
  /** Frases per a l'app: per què no compta o per què s'ha corregit. */
  avisos: string[];
}

const ESCALA_AVIS = "Cap mesura és gratis: revisa qui hi perd.";

const suma = (impactes: Impacts): number => IMPACT_INDICATOR_IDS.reduce((s, id) => s + impactes[id], 0);
const perIndicador = (value: (id: ImpactIndicatorId) => number): Impacts =>
  Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, value(id)])) as Impacts;
const zero = (): Impacts => perIndicador(() => 0);
const limita = (impactes: Impacts): Impacts =>
  perIndicador((id) => Math.max(-MAX_IMPACT, Math.min(MAX_IMPACT, Math.round(impactes[id]))));

/** Suma d'impactes de la millor de les opcions de referència de la situació. */
export function sumaMaximaReferencia(situacio: SituacioArbre): number {
  return Math.max(...Object.values(situacio.opcions).map((o) => suma(o.impactesBase)));
}

/** Què falla de l'escala, o `null` si està bé: cal algun negatiu i no passar de la millor + 1. */
export function problemaEscala(impactes: Impacts, maxRef: number): string | null {
  const total = suma(impactes);
  if (!IMPACT_INDICATOR_IDS.some((id) => impactes[id] < 0)) {
    return `${ESCALA_AVIS} Ara cap indicador no baixa.`;
  }
  if (total > maxRef + 1) {
    return `${ESCALA_AVIS} La suma dels impactes (${total}) passa de ${maxRef + 1}, el màxim d'aquesta situació.`;
  }
  return null;
}

/**
 * Retalla els positius, d'un en un i començant pel més gran, fins que la suma no passa de la millor
 * opció + 1. Si no hi ha cap negatiu, fins que no passa de la millor opció.
 */
export function retallaEscala(impactes: Impacts, maxRef: number): Impacts {
  const result = { ...impactes };
  const hiHaNegatiu = IMPACT_INDICATOR_IDS.some((id) => result[id] < 0);
  const limit = hiHaNegatiu ? maxRef + 1 : maxRef;
  while (suma(result) > limit) {
    const mesGran = IMPACT_INDICATOR_IDS.reduce<ImpactIndicatorId | undefined>(
      (best, id) => (result[id] > 0 && (best === undefined || result[id] > result[best]) ? id : best),
      undefined,
    );
    if (!mesGran) break;
    result[mesGran] -= 1;
  }
  return result;
}

/** Viabilitat baixa: els positius a la meitat, arrodonint cap a zero. */
export function redueixPerViabilitat(impactes: Impacts): Impacts {
  return perIndicador((id) => (impactes[id] > 0 ? Math.trunc(impactes[id] / 2) : impactes[id]));
}

/**
 * Verifica la proposta de la IA: descarta les etiquetes desconegudes, limita a −2…+2, la deixa sense
 * efecte si no és vàlida o no té cap actuació coneguda, assegura l'escala i aplica la viabilitat.
 */
export function verificaProposta(
  ia: PropostaIa,
  opts: {
    actuacions: ReadonlySet<string>;
    maxRef: number;
    /**
     * Sense cap etiqueta coneguda, impactes a 0 (per defecte, `true`): al mandat les etiquetes porten les
     * regles i els diferits de l'arbre. El simulador no en té, i hi passa `false`.
     */
    requereixEtiquetes?: boolean;
  },
): PropostaVerificada {
  const etiquetes = [...new Set(ia.etiquetes)].filter((e) => opts.actuacions.has(e));
  const etiquetesDescartades = [...new Set(ia.etiquetes)].filter((e) => !opts.actuacions.has(e));
  const base = { ...ia, etiquetes, etiquetesDescartades };

  if (!ia.valida || ia.invalidacio) {
    // Si la IA diu que no és vàlida però no diu per què, es tracta com a fora de tema.
    const invalidacio = ia.invalidacio ?? { tipus: "foraDeTema" as const, motiu: "No respon a la situació." };
    return {
      ...base,
      valida: false,
      invalidacio,
      impactesBase: zero(),
      avisos: [`La proposta no és vàlida: ${invalidacio.motiu}`],
    };
  }
  if (etiquetes.length === 0 && opts.requereixEtiquetes !== false) {
    return {
      ...base,
      impactesBase: zero(),
      avisos: ["No s'ha pogut relacionar la proposta amb cap actuació municipal coneguda: no canvia res."],
    };
  }

  const avisos: string[] = [];
  let impactes = limita(ia.impactesBase);
  if (problemaEscala(impactes, opts.maxRef)) {
    impactes = retallaEscala(impactes, opts.maxRef);
    avisos.push(`S'han retallat els beneficis de la proposta. ${ESCALA_AVIS}`);
  }
  if (ia.viabilitat === "baixa") {
    impactes = redueixPerViabilitat(impactes);
    avisos.push(`Bona idea, però difícil d'aplicar: ${ia.motiuViabilitat}`);
  }
  return { ...base, impactesBase: impactes, avisos };
}

/**
 * Opció de l'arbre per a la proposta: els seus impactes base i les regles i els diferits de les opcions
 * de la mateixa situació amb què comparteix alguna etiqueta. Així passa per l'arbre com qualsevol altra.
 */
export function opcioDeProposta(
  proposta: { etiquetes: readonly string[]; impactesBase: Impacts },
  situacio: SituacioArbre,
): OpcioArbre {
  const germanes = Object.values(situacio.opcions).filter((o) =>
    o.etiquetes.some((e) => proposta.etiquetes.includes(e)),
  );
  const unics = <T>(items: T[]): T[] => [...new Map(items.map((i) => [JSON.stringify(i), i])).values()];
  return {
    etiquetes: [...proposta.etiquetes],
    impactesBase: { ...proposta.impactesBase },
    regles: unics(germanes.flatMap((o) => o.regles)),
    diferits: unics(germanes.flatMap((o) => o.diferits)),
  };
}
