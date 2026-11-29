/**
 * «💡 Prova la teva idea»: simulador aïllat. La persona escriu un problema i una solució; la IA en fa,
 * en una sola crida, una situació (amb el format de la biblioteca) i una opció nova, amb el mateix procés
 * que la proposta lliure (`analitzaAmbReintent`). El codi la verifica i la juga un sol torn des de l'estat
 * inicial, sense diferits ni triggers, i després la IA hi posa les opinions com sempre.
 *
 * No toca el mandat: no hi ha partida ni historial, i res no es desa enlloc fora de la memòria cau.
 * Si la IA falla en qualsevol pas, no s'inventa cap resultat.
 */
import { z } from "zod";
import { analitzaAmbReintent, buildPropostaSystemPrompt, normalitzaProposta } from "./ai/proposta.js";
import { neutralizeDelimiters } from "./ai/prompt.js";
import type { LlmProvider } from "./ai/providers.js";
import type { ReactionsService } from "./ai/reactions.js";
import { motiuDelCanvi } from "./ai/reserva.js";
import type { AiMode } from "./config.js";
import type { Actuacio, Arbre, SituacioArbre } from "./content/arbre.js";
import type { Indicator, Profile, Scenario } from "./content/schemas.js";
import { buildReactions, type DecisionResult } from "./decision.js";
import { reprodueix, type Base } from "./engine/arbre.js";
import { zeroImpacts } from "./engine/index.js";
import { prefiltra } from "./engine/prefiltre.js";
import {
  MAX_PROPOSTA,
  MIN_PROPOSTA,
  opcioDeProposta,
  PROPOSTA_OPCIO_ID,
  propostaIaSchema,
  sumaMaximaReferencia,
  type TipusInvalidacio,
} from "./engine/proposta.js";
import { textosInvalidacio, type PropostaApi } from "./partida.js";

export const MIN_PROBLEMA = 10;
export const MAX_PROBLEMA = 200;
export const MIN_SOLUCIO = MIN_PROPOSTA;
export const MAX_SOLUCIO = MAX_PROPOSTA;
export const MISSATGE_SENSE_IA = "Ara no podem simular la idea, torna-ho a provar.";
export const CATEGORIES_PLACEHOLDER = "{{CATEGORIES}}";
/** Id de la situació que es juga al motor (no és cap situació de la biblioteca). */
const SITUACIO_SIMULADA = 1_000_000;
/** Id de l'opció de referència: no fer res. Amb impactes 0, la satisfacció es compara amb no actuar. */
const OPCIO_SENSE_ACTUAR = "A";
const MAX_MEMORIA = 200;

export class SimuladorError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "SimuladorError";
  }
}

/** La sortida de la IA: la de la proposta lliure més la situació, amb una de les categories del joc. */
export function simuladorIaSchema(categories: readonly string[]) {
  const situacio = z.object({
    titol: z.string().trim().min(1).max(80),
    categoria: z.string().trim().refine((c) => categories.includes(c), {
      message: `ha de ser una d'aquestes categories: ${categories.join(", ")}`,
    }),
    context: z.string().trim().min(1).max(500),
  });
  return propostaIaSchema
    .extend({ situacio: situacio.nullable() })
    .refine((ia) => !ia.valida || ia.invalidacio !== null || ia.situacio !== null, {
      message: "si la idea és vàlida, cal la `situacio`",
      path: ["situacio"],
    });
}
export type SimuladorIa = z.infer<ReturnType<typeof simuladorIaSchema>>;

/** El prompt de la proposta lliure, tal qual, i al final les instruccions del mode simulador. */
export function buildSimuladorSystemPrompt(
  propostaTemplate: string,
  simuladorTemplate: string,
  perfils: readonly Profile[],
  actuacions: readonly Actuacio[],
  categories: readonly string[],
): string {
  const extra = simuladorTemplate.replace(CATEGORIES_PLACEHOLDER, () => categories.map((c) => `- ${c}`).join("\n"));
  return buildPropostaSystemPrompt(`${propostaTemplate.trimEnd()}\n\n${extra}`, perfils, actuacions);
}

export function buildSimuladorMessage(input: { problema: string; solucio: string; maxRef: number }): string {
  return [
    "<problema_usuari>",
    neutralizeDelimiters(input.problema),
    "</problema_usuari>",
    "",
    "<escala>",
    `La suma màxima de referència és ${input.maxRef}.`,
    "</escala>",
    "",
    "<proposta_usuari>",
    neutralizeDelimiters(input.solucio),
    "</proposta_usuari>",
    "",
    "Analitza la idea en mode simulador i respon només amb l'objecte JSON.",
  ].join("\n");
}

/** Escala d'una situació típica: la mediana de la millor suma de cada situació de l'arbre. */
export function maxRefTipic(arbre: Arbre): number {
  const sumes = arbre.situacions.map(sumaMaximaReferencia).sort((a, b) => a - b);
  return sumes[Math.floor(sumes.length / 2)] ?? 0;
}

/** Les 10 categories de la biblioteca, en l'ordre en què hi surten. */
export const categoriesDe = (situacions: readonly Scenario[]): string[] => [...new Set(situacions.map((s) => s.categoria))];

/** El resultat té la forma d'una decisió, perquè l'app reaprofiti la pantalla de reaccions. */
export interface SimulacioApi extends DecisionResult {
  regles: string[];
  proposta: PropostaApi;
  /** La situació que ha escrit la IA a partir del problema, amb l'opció de la solució. */
  situacio: Scenario;
  problema: string;
}

/** Mateixos textos que la proposta lliure; els intents els porta l'app, perquè no hi ha partida. */
export interface SimulacioInvalidada {
  invalidacio: { tipus: TipusInvalidacio; titol: string; motiu: string; pista?: string; recordatori?: string };
}

export interface SimuladorService {
  /** L'interruptor `FEATURE_SIMULADOR`. */
  readonly activat: boolean;
  /** Activat i amb IA. */
  readonly disponible: boolean;
  simula(input: { problema: string; solucio: string }): Promise<SimulacioApi | SimulacioInvalidada>;
}

export function createSimuladorService(deps: {
  activat: boolean;
  provider: LlmProvider | null;
  mode: AiMode;
  systemPrompt: string;
  actuacions: readonly Actuacio[];
  categories: readonly string[];
  perfils: readonly Profile[];
  indicadors: readonly Indicator[];
  reactions: ReactionsService;
  timeoutMs: number;
  maxRef: number;
  logger?: { warn(message: string): void };
}): SimuladorService {
  const logger = deps.logger ?? console;
  const provider = deps.mode === "reserva" ? null : deps.provider;
  const actuacions = new Set(deps.actuacions.map((a) => a.id));
  const schema = simuladorIaSchema(deps.categories);
  const memoria = new Map<string, SimulacioApi>();
  const clau = (problema: string, solucio: string) => `${normalitzaProposta(problema)}|${normalitzaProposta(solucio)}`;

  const invalidada = (tipus: TipusInvalidacio, motiu: string): SimulacioInvalidada => {
    const { greu: _greu, ...textos } = textosInvalidacio(tipus);
    return { invalidacio: { tipus, motiu, ...textos } };
  };

  /** Un sol torn des de l'estat inicial: una situació amb «no fer res» de referència i la idea. */
  const juga = (proposta: { etiquetes: string[]; impactesBase: ReturnType<typeof zeroImpacts> }) => {
    const situacio: SituacioArbre = {
      situacio: SITUACIO_SIMULADA,
      opcions: {
        [OPCIO_SENSE_ACTUAR]: { etiquetes: [], impactesBase: zeroImpacts(), regles: [], diferits: [] },
      },
    };
    const base: Base = {
      arbre: { mandat: { torns: 1, aleatori: false, situacions: [SITUACIO_SIMULADA] }, situacions: [situacio] },
      perfils: deps.perfils,
      indicadors: deps.indicadors,
      triggers: [],
    };
    const opcio = { ...opcioDeProposta(proposta, situacio), diferits: [] };
    const sim = reprodueix(base, {
      llavor: 0,
      historial: [{ situacio: SITUACIO_SIMULADA, opcio: PROPOSTA_OPCIO_ID, ajustos: {}, proposta: opcio }],
    });
    return sim.torns[0]!;
  };

  return {
    activat: deps.activat,
    disponible: deps.activat && provider !== null,

    async simula({ problema, solucio }) {
      if (!deps.activat) throw new SimuladorError(404, "El simulador no està activat.");
      if (!provider) throw new SimuladorError(503, MISSATGE_SENSE_IA);

      const filtre = prefiltra(solucio);
      if (!filtre.ok) return invalidada(filtre.tipus, filtre.motiu);

      const key = clau(problema, solucio);
      const guardada = memoria.get(key);
      if (guardada) return guardada;

      const analisi = await analitzaAmbReintent({
        provider,
        systemPrompt: deps.systemPrompt,
        missatge: buildSimuladorMessage({ problema, solucio, maxRef: deps.maxRef }),
        schema,
        actuacions,
        maxRef: deps.maxRef,
        timeoutMs: deps.timeoutMs,
        logger,
        nom: "simulador",
        requereixEtiquetes: false,
      });
      if (!analisi.ok) throw new SimuladorError(503, MISSATGE_SENSE_IA);
      const { ia, proposta } = analisi;
      if (!proposta.valida || proposta.invalidacio) {
        const inv = proposta.invalidacio ?? { tipus: "foraDeTema" as const, motiu: "No respon al problema." };
        return invalidada(inv.tipus, inv.motiu);
      }
      const situacioIa = ia.situacio!;

      const torn = juga(proposta);
      const { resultat } = torn;
      const perfils = new Map(deps.perfils.map((p) => [p.id, p]));
      const efectes = resultat.satisfaccio.flatMap((s) => {
        const perfil = perfils.get(s.perfil);
        return perfil ? [{ perfil: s.perfil, canvi: s.canvi, motiu: motiuDelCanvi(perfil, s, resultat.impactes) }] : [];
      });
      const ai = await deps.reactions.request({
        situacio: `${situacioIa.titol}. ${situacioIa.context}`,
        resposta: proposta.text,
        context: { impactes: resultat.impactes, motius: Object.values(proposta.justificacio), efectes },
      });
      // Res de reserva inventada: si les opinions no arriben de la IA, no hi ha simulació.
      if (ai.source !== "ia") {
        logger.warn(`[ia] simulador: les opinions han sortit de la reserva (${ai.motiu})`);
        throw new SimuladorError(503, MISSATGE_SENSE_IA);
      }

      const simulacio: SimulacioApi = {
        source: "ia",
        interpretacio: proposta.interpretacio,
        valida: true,
        consequencia: proposta.consequencia,
        impactes: resultat.impactes,
        reaccions: buildReactions(deps.perfils, resultat.satisfaccio, ai.sortida),
        indicadors: resultat.indicadors,
        convivencia: resultat.convivencia,
        estat: resultat.estat,
        regles: [],
        problema,
        situacio: {
          id: "simulacio",
          categoria: situacioIa.categoria,
          titol: situacioIa.titol,
          context: situacioIa.context,
          opcions: [{ id: PROPOSTA_OPCIO_ID.toLowerCase(), text: proposta.text }],
        },
        proposta: {
          original: solucio,
          text: proposta.text,
          interpretacio: proposta.interpretacio,
          viabilitat: proposta.viabilitat,
          motiuViabilitat: proposta.motiuViabilitat,
          justificacio: proposta.justificacio,
          etiquetes: proposta.etiquetes,
          avisos: proposta.avisos,
        },
      };
      if (memoria.size >= MAX_MEMORIA) memoria.delete(memoria.keys().next().value!);
      memoria.set(key, simulacio);
      return simulacio;
    },
  };
}

