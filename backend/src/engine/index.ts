/**
 * Motor de La Plaça: funcions pures que converteixen la resposta de la IA en números.
 * La IA proposa impactes i ajustos; aquí es limiten i es calcula tota la resta.
 */
import {
  IMPACT_INDICATOR_IDS,
  type ImpactIndicatorId,
  type Indicator,
  type Profile,
  type Weights,
} from "../content/schemas.js";
import {
  INITIAL_SATISFACTION,
  MAX_AJUST,
  MAX_IMPACT,
  MAX_VALUE,
  MIN_VALUE,
  NEUTRAL_CHANGE,
  PENALTY_PER_DEVIATION_POINT,
  PENALTY_PER_UNHAPPY,
  POINTS_PER_AJUST,
  POINTS_PER_IMPACT,
  POINTS_PER_RELATIVE_IMPACT,
  SATISFACTION_REFERENCE_WEIGHT,
  SATISFACTION_RETENTION,
  UNHAPPY_THRESHOLD,
} from "./constants.js";

export type Impacts = Record<ImpactIndicatorId, number>;
export type IndicatorValues = Record<ImpactIndicatorId, number>;

export interface GameState {
  indicadors: IndicatorValues;
  /** Satisfacció (0–100) per id de perfil. */
  satisfaccio: Record<string, number>;
}

/** El que el motor necessita de la resposta de la IA. */
export interface TurnInput {
  valida: boolean;
  impactes: Impacts;
  /** Ajust de la IA (−1…+1) per id de perfil. */
  ajustos: Readonly<Record<string, number>>;
  /** Impacte directe de la mesura per id de perfil (−2…+2), de la biblioteca. Opcional. */
  impactesPerfil?: Readonly<Record<string, number>>;
  /**
   * Mitjana dels impactes de les opcions de la situació: la satisfacció es compara amb el que es
   * podia haver fet (vegeu `SATISFACTION_REFERENCE_WEIGHT`). Opcional: sense, no hi ha referència.
   */
  referencia?: Impacts;
}

export interface SatisfactionDelta {
  /** Punts que surten dels pesos del perfil i dels impactes. */
  perPesos: number;
  /** Punts que surten de l'impacte directe de la biblioteca, relatiu a la resta de perfils. */
  perDirecte: number;
  /** Punts que surten de l'ajust de la IA. */
  perAjust: number;
  total: number;
}

export interface ProfileOutcome extends SatisfactionDelta {
  perfil: string;
  abans: number;
  despres: number;
  /** Canvi real aplicat (pot ser menor que `total` si topa amb 0 o 100). */
  canvi: number;
  /** Part de l'oblit: punts que la satisfacció retorna cap a l'inici abans de la decisió. */
  oblit: number;
}

export interface Convivencia {
  valor: number;
  mitjana: number;
  desviacio: number;
  penalitzacioDesviacio: number;
  perfilsDescontents: number;
  penalitzacioDescontents: number;
}

export interface TurnResult {
  /** Impactes que s'han aplicat de veritat (limitats, o a 0 si la resposta no és vàlida). */
  impactes: Impacts;
  indicadors: { abans: IndicatorValues; despres: IndicatorValues };
  satisfaccio: ProfileOutcome[];
  convivencia: { abans: Convivencia; despres: Convivencia };
  estat: GameState;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
/** Arrodoneix a enter i evita el −0. */
const round = (value: number): number => Math.round(value) + 0;
const roundTo1 = (value: number): number => Math.round(value * 10) / 10 + 0;
const finiteOrZero = (value: number): number => (Number.isFinite(value) ? value : 0);
const mean = (values: readonly number[]): number =>
  values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length;
const standardDeviation = (values: readonly number[]): number => {
  const m = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - m) ** 2)));
};

function perIndicator(value: (id: ImpactIndicatorId) => number): Record<ImpactIndicatorId, number> {
  return Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, value(id)])) as Record<
    ImpactIndicatorId,
    number
  >;
}

export function zeroImpacts(): Impacts {
  return perIndicator(() => 0);
}

/** Impactes que compten: enters de −2 a +2, o tots a 0 si la resposta no és vàlida. */
export function effectiveImpacts(impacts: Impacts, valida: boolean): Impacts {
  if (!valida) return zeroImpacts();
  return perIndicator((id) => clamp(round(finiteOrZero(impacts[id])), -MAX_IMPACT, MAX_IMPACT));
}

/** Cada punt d'impacte mou 5 punts l'indicador, sempre entre 0 i 100. */
export function applyImpacts(values: IndicatorValues, impacts: Impacts): IndicatorValues {
  return perIndicator((id) =>
    clamp(values[id] + impacts[id] * POINTS_PER_IMPACT, MIN_VALUE, MAX_VALUE),
  );
}

/**
 * Part relativa de l'impacte directe: per a cada perfil, el seu impacte menys la mitjana dels
 * perfils que en tenen. Un perfil sense dada (el veí personalitzat, o una proposta de la IA) val 0.
 */
export function relativeImpacts(
  impactesPerfil: Readonly<Record<string, number>> | undefined,
  profiles: readonly Profile[],
): Record<string, number> {
  const ambDada = profiles
    .map((p) => impactesPerfil?.[p.id])
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v))
    .map((v) => clamp(v, -MAX_IMPACT, MAX_IMPACT));
  const mitjana = mean(ambDada);
  return Object.fromEntries(
    profiles.map((p) => {
      const valor = impactesPerfil?.[p.id];
      const dada = typeof valor === "number" && Number.isFinite(valor);
      return [p.id, dada ? clamp(valor, -MAX_IMPACT, MAX_IMPACT) - mitjana : 0];
    }),
  );
}

/**
 * Impactes tal com els viuen els perfils: l'impacte real menys la part de la mitjana de les opcions
 * de la situació que diu `SATISFACTION_REFERENCE_WEIGHT`. Sense referència, l'impacte real.
 */
export function perceivedImpacts(impacts: Impacts, referencia: Impacts | undefined): Impacts {
  if (!referencia) return impacts;
  return perIndicator((id) => impacts[id] - finiteOrZero(referencia[id]) * SATISFACTION_REFERENCE_WEIGHT);
}

/**
 * Satisfacció = Σ(pes × impacte percebut) × 5 + impacte directe relatiu × 10 + ajust de la IA (−1…+1) × 5.
 * L'impacte percebut és el real menys la mitjana de les opcions de la situació (`perceivedImpacts`).
 */
export function satisfactionDelta(
  pesos: Weights,
  impacts: Impacts,
  ajust: number,
  impacteRelatiu = 0,
): SatisfactionDelta {
  const weightedSum = IMPACT_INDICATOR_IDS.reduce((sum, id) => sum + pesos[id] * impacts[id], 0);
  const perPesos = round(weightedSum * POINTS_PER_IMPACT);
  const perDirecte = round(finiteOrZero(impacteRelatiu) * POINTS_PER_RELATIVE_IMPACT);
  const perAjust = clamp(round(finiteOrZero(ajust)), -MAX_AJUST, MAX_AJUST) * POINTS_PER_AJUST + 0;
  return { perPesos, perDirecte, perAjust, total: perPesos + perDirecte + perAjust };
}

/**
 * Ajust de la IA que no contradiu el canvi que el joc ja ha calculat: si el canvi previst és clar
 * (|previst| ≥ 5) i l'ajust, de signe contrari, el deixaria a la zona neutra o a l'altre costat, es
 * descarta. Així l'opinió (escrita en el sentit del canvi previst) i el número final quadren.
 */
export function ajustCoherent(previst: number, ajust: number): number {
  const a = clamp(round(finiteOrZero(ajust)), -MAX_AJUST, MAX_AJUST);
  if (a === 0 || Math.abs(previst) < NEUTRAL_CHANGE || Math.sign(a) === Math.sign(previst)) return a;
  return Math.abs(previst + a * POINTS_PER_AJUST) < NEUTRAL_CHANGE || Math.sign(previst + a * POINTS_PER_AJUST) !== Math.sign(previst)
    ? 0
    : a;
}

export function applySatisfaction(current: number, delta: number): number {
  return clamp(current + delta, MIN_VALUE, MAX_VALUE);
}

/** Oblit: la satisfacció es retorna una part cap a l'inici (50). Una decisió no vàlida no oblida res. */
export function forgetSatisfaction(current: number): number {
  const retained = INITIAL_SATISFACTION + (current - INITIAL_SATISFACTION) * SATISFACTION_RETENTION;
  return clamp(round(retained), MIN_VALUE, MAX_VALUE);
}

/** Convivència = mitjana − ½ desviació típica − 10 per cada perfil per sota de 25. */
export function computeConvivencia(satisfactions: readonly number[]): Convivencia {
  const mitjana = mean(satisfactions);
  const desviacio = standardDeviation(satisfactions);
  const penalitzacioDesviacio = desviacio * PENALTY_PER_DEVIATION_POINT;
  const perfilsDescontents = satisfactions.filter((s) => s < UNHAPPY_THRESHOLD).length;
  const penalitzacioDescontents = perfilsDescontents * PENALTY_PER_UNHAPPY;
  const valor = clamp(
    round(mitjana - penalitzacioDesviacio - penalitzacioDescontents),
    MIN_VALUE,
    MAX_VALUE,
  );
  return {
    valor,
    mitjana: roundTo1(mitjana),
    desviacio: roundTo1(desviacio),
    penalitzacioDesviacio: roundTo1(penalitzacioDesviacio),
    perfilsDescontents,
    penalitzacioDescontents,
  };
}

export function initialState(
  indicators: readonly Indicator[],
  profiles: readonly Profile[],
): GameState {
  const initialValue = (id: ImpactIndicatorId): number =>
    indicators.find((i) => i.id === id)?.valorInicial ?? INITIAL_SATISFACTION;
  return {
    indicadors: perIndicator(initialValue),
    satisfaccio: Object.fromEntries(profiles.map((p) => [p.id, INITIAL_SATISFACTION])),
  };
}

/** Aplica una decisió a l'estat i retorna què ha canviat, sense modificar l'estat d'entrada. */
export function resolveTurn(
  state: GameState,
  input: TurnInput,
  profiles: readonly Profile[],
): TurnResult {
  const impactes = effectiveImpacts(input.impactes, input.valida);
  const indicadors = applyImpacts(state.indicadors, impactes);
  const relatius = relativeImpacts(input.impactesPerfil, profiles);
  const percebuts = perceivedImpacts(impactes, input.referencia);

  const satisfaccio = profiles.map((profile): ProfileOutcome => {
    const abans = state.satisfaccio[profile.id] ?? INITIAL_SATISFACTION;
    // Una resposta no vàlida no mou cap número: ni l'ajust, ni l'impacte directe, ni l'oblit.
    const ajust = input.valida ? (input.ajustos[profile.id] ?? 0) : 0;
    const relatiu = input.valida ? (relatius[profile.id] ?? 0) : 0;
    const base = input.valida ? forgetSatisfaction(abans) : abans;
    const delta = satisfactionDelta(profile.pesos, percebuts, ajust, relatiu);
    const despres = applySatisfaction(base, delta.total);
    return {
      perfil: profile.id,
      abans,
      despres,
      canvi: despres - abans,
      oblit: base - abans,
      ...delta,
    };
  });

  return {
    impactes,
    indicadors: { abans: { ...state.indicadors }, despres: indicadors },
    satisfaccio,
    convivencia: {
      abans: computeConvivencia(satisfaccio.map((s) => s.abans)),
      despres: computeConvivencia(satisfaccio.map((s) => s.despres)),
    },
    estat: {
      indicadors,
      satisfaccio: Object.fromEntries(satisfaccio.map((s) => [s.perfil, s.despres])),
    },
  };
}
