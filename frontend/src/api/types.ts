// Tipus de les respostes del backend.
// Còpia manual de backend/src/content/schemas.ts, backend/src/engine/index.ts,
// backend/src/decision.ts i backend/src/partida.ts: si canvien allà, canvien aquí.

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

// --- Partida amb l'arbre de decisions ---

export interface JugadaApi {
  situacioId: string;
  opcioId: string;
  ajustos: Record<string, number>;
}

/** El que l'app guarda de la partida i envia a cada petició. */
export interface PartidaApi {
  llavor: number;
  historial: JugadaApi[];
}

export interface DiferitApi {
  /** Per què arriba aquesta situació. */
  per: string;
  origen: { torn: number; situacioId: string; titol: string; opcio: string };
}

/** La situació que toca ara. */
export interface SeguentApi {
  torn: number;
  torns: number;
  situacioId: string;
  diferit?: DiferitApi;
}

export interface EstatPartida {
  partida: PartidaApi;
  seguent: SeguentApi | null;
}

/** La situació i l'opció triada. No hi ha text lliure (DECISIONS.md). */
export interface DecisionRequest {
  partida: PartidaApi;
  situacioId: string;
  opcioId: string;
}

export interface Introduccio {
  situacioId: string;
  text: string;
  source: "ia" | "reserva";
}

export interface OpcioCami {
  opcioId: string;
  text: string;
  triada: boolean;
  branca?: { convivencia: number; satisfaccio: Record<string, number>; aproximacions: string[] };
}

export interface TornCami {
  torn: number;
  situacioId: string;
  titol: string;
  categoria: string;
  diferit?: DiferitApi;
  opcions: OpcioCami[];
}

export interface MediadorDecisio {
  torn: number;
  titol: string;
  analisi: string;
}

export interface MediadorSortida {
  sintesi: string;
  decisions: MediadorDecisio[];
  perspectives: string;
  contrafactuals: string;
}

export interface MediadorResult {
  source: "ia" | "reserva";
  sortida: MediadorSortida;
}

export interface ResumApi {
  real: { convivencia: number; satisfaccio: Record<string, number> };
  cami: TornCami[];
  mediador: MediadorResult;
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
  /** Frases de les regles de context que s'han activat («Per què ha passat això»). */
  regles: string[];
  /** Si aquesta situació havia arribat per una decisió antiga. */
  diferit?: DiferitApi;
  partida: PartidaApi;
  /** La situació següent, o `null` si el mandat s'ha acabat. */
  seguent: SeguentApi | null;
}