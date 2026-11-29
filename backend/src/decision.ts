/**
 * Nucli del joc: una situació i una resposta entren; surten què passa a la plaça,
 * l'opinió de cada personatge i els números nous. El fan servir l'script
 * `npm run provar` i `POST /api/decision`.
 */
import type { FallbackReason, ReactionsService } from "./ai/reactions.js";
import type { AiOutput } from "./ai/schema.js";
import type { GameContent, Profile, Scenario } from "./content/schemas.js";
import { POINTS_PER_AJUST } from "./engine/constants.js";
import {
  initialState,
  resolveTurn,
  type Convivencia,
  type GameState,
  type Impacts,
  type IndicatorValues,
  type ProfileOutcome,
} from "./engine/index.js";

export const MAX_RESPOSTA_LENGTH = 280;
export const MAX_SITUACIO_LENGTH = 1500;

export class InvalidDecisionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidDecisionError";
  }
}

export interface DecisionInput {
  situacio: string;
  /** Text lliure o el text d'una opció. */
  resposta: string;
  /** Estat abans de decidir; si no hi és, l'inicial de la partida. */
  estat?: GameState;
}

export interface DecisionReaction {
  perfil: string;
  rol: string;
  nom: string;
  opinio: string;
  motiu: string;
  /** Ajust de la IA que s'ha aplicat (−1, 0 o +1). */
  ajust: number;
  satisfaccio: {
    abans: number;
    despres: number;
    canvi: number;
    perPesos: number;
    /** Part que surt de l'impacte directe de la mesura sobre aquest perfil (biblioteca). */
    perDirecte: number;
    perAjust: number;
  };
}

export interface DecisionResult {
  source: "ia" | "reserva";
  motiuReserva?: FallbackReason;
  interpretacio: string;
  valida: boolean;
  consequencia: string;
  /** Impactes aplicats (a 0 si la resposta no és vàlida). */
  impactes: Impacts;
  reaccions: DecisionReaction[];
  indicadors: { abans: IndicatorValues; despres: IndicatorValues };
  convivencia: { abans: Convivencia; despres: Convivencia };
  /** Estat després de la decisió, per enviar-lo a la decisió següent. */
  estat: GameState;
}

export type Decide = (input: DecisionInput) => Promise<DecisionResult>;

/** Text de la situació que rep la IA. */
export function describeScenario(scenario: Scenario): string {
  return `${scenario.titol}. ${scenario.context}`;
}

function validText(value: string, field: string, maxLength: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new InvalidDecisionError(`Falta ${field.toLowerCase()}.`);
  if (trimmed.length > maxLength) {
    throw new InvalidDecisionError(`${field} pot tenir com a màxim ${maxLength} caràcters.`);
  }
  return trimmed;
}

/** Reacció de cada perfil: el text de la IA i el canvi de satisfacció que ha calculat el motor. */
export function buildReactions(
  perfils: readonly Profile[],
  satisfaccio: readonly ProfileOutcome[],
  sortida: AiOutput,
): DecisionReaction[] {
  const profilesById = new Map(perfils.map((p) => [p.id, p]));
  const aiReactions = new Map(sortida.reaccions.map((r) => [r.perfil, r]));
  return satisfaccio.map(({ perfil, abans, despres, canvi, perPesos, perDirecte, perAjust }) => {
    const profile = profilesById.get(perfil);
    const reaction = aiReactions.get(perfil);
    return {
      perfil,
      rol: profile?.rol ?? perfil,
      nom: profile?.nom ?? perfil,
      opinio: reaction?.opinio ?? "",
      motiu: reaction?.motiu ?? "",
      ajust: perAjust / POINTS_PER_AJUST + 0,
      satisfaccio: { abans, despres, canvi, perPesos, perDirecte, perAjust },
    };
  });
}

export function createDecider(deps: { content: GameContent; reactions: ReactionsService }): Decide {
  const { perfils, indicadors } = deps.content;
  const start = initialState(indicadors, perfils);

  return async ({ situacio, resposta, estat = start }) => {
    const ai = await deps.reactions.request({
      situacio: validText(situacio, "La situació", MAX_SITUACIO_LENGTH),
      resposta: validText(resposta, "La resposta", MAX_RESPOSTA_LENGTH),
    });
    const { sortida } = ai;
    const turn = resolveTurn(
      estat,
      {
        valida: sortida.valida,
        impactes: sortida.impactes,
        ajustos: Object.fromEntries(sortida.reaccions.map((r) => [r.perfil, r.ajust])),
      },
      perfils,
    );
    const reaccions = buildReactions(perfils, turn.satisfaccio, sortida);

    return {
      source: ai.source,
      ...(ai.source === "reserva" ? { motiuReserva: ai.motiu } : {}),
      interpretacio: sortida.interpretacio,
      valida: sortida.valida,
      consequencia: sortida.consequencia,
      impactes: turn.impactes,
      reaccions,
      indicadors: turn.indicadors,
      convivencia: turn.convivencia,
      estat: turn.estat,
    };
  };
}
