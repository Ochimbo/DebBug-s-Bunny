// Tipus de les respostes del backend.
// Còpia manual de backend/src/content/schemas.ts, backend/src/engine/index.ts i
// backend/src/decision.ts: si canvien allà, canvien aquí.

export type ImpactIndicatorId =
  | "descans"
  | "accessibilitat"
  | "economia"
  | "vidaSocial"
  | "espaiCuidat";
export type IndicatorId = ImpactIndicatorId | "convivencia";

export interface Profile {
  id: string;
  rol: string;
  nom: string;
  edat: number;
  emoji: string;
  descripcio: string;
  necessitats: string[];
  molesties: string[];
  horaris: string;
  toDeVeu: string;
  pesos: Record<ImpactIndicatorId, number>;
  reaccioReserva: string;
}

export interface Indicator {
  id: IndicatorId;
  nom: string;
  emoji: string;
  descripcio: string;
  valorInicial: number;
  origen: "impactes" | "calculat";
}

export interface ScenarioOption {
  id: string;
  text: string;
}

export interface Scenario {
  id: string;
  categoria: string;
  titol: string;
  context: string;
  opcions: ScenarioOption[];
}

export interface GameContent {
  perfils: Profile[];
  indicadors: Indicator[];
  situacions: Scenario[];
}

// --- POST /api/decision ---

export type IndicatorValues = Record<ImpactIndicatorId, number>;

/** Estat de la partida: es rep amb cada decisió i s'envia amb la següent. */
export interface GameState {
  indicadors: IndicatorValues;
  satisfaccio: Record<string, number>;
}

/** La situació i l'opció triada. No hi ha text lliure (DECISIONS.md). */
export interface DecisionRequest {
  situacioId: string;
  opcioId: string;
  estat?: GameState;
}

export interface Convivencia {
  valor: number;
  mitjana: number;
  desviacio: number;
  penalitzacioDesviacio: number;
  perfilsDescontents: number;
  penalitzacioDescontents: number;
}

export interface DecisionReaction {
  perfil: string;
  rol: string;
  nom: string;
  opinio: string;
  motiu: string;
  ajust: number;
  satisfaccio: { abans: number; despres: number; canvi: number; perPesos: number; perAjust: number };
}

export type FallbackReason =
  | "mode-reserva"
  | "sense-proveidor"
  | "temps-esgotat"
  | "error-proveidor"
  | "json-invalid";

export interface DecisionResult {
  source: "ia" | "reserva";
  motiuReserva?: FallbackReason;
  interpretacio: string;
  valida: boolean;
  consequencia: string;
  impactes: Record<ImpactIndicatorId, number>;
  reaccions: DecisionReaction[];
  indicadors: { abans: IndicatorValues; despres: IndicatorValues };
  convivencia: { abans: Convivencia; despres: Convivencia };
  estat: GameState;
}
