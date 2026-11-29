// Tipus de les respostes del backend.
// Còpia manual de backend/src/content/schemas.ts, backend/src/engine/index.ts,
// backend/src/decision.ts i backend/src/partida.ts: si canvien allà, canvien aquí.

export type ImpactIndicatorId =
  | "descans"
  | "accessibilitat"
  | "economia"
  | "vidaSocial"
  | "espaiCuidat"
  | "seguretat";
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
  personalitzat?: DadesVei;
}

export interface SeleccioVei {
  nom: string;
  edat: string;
  ocupacio: string;
  familia: string;
  entorn?: string;
  mobilitat: string[];
  aficions: string[];
  personalitat: string[];
  prioritats: string[];
  necessitats: string[];
  avatar: string;
}

export interface DadesVei {
  seleccio: SeleccioVei;
  detalls: {
    personalitat: string;
    interessos: string[];
    prioritats: { id: string; motiu: string }[];
    espaiPublic: string;
    conflictes: string[];
  };
}

export type VeiPersonalitzat = Profile & { id: "personalitzat"; personalitzat: DadesVei };
export type OpcioVei = { id: string; text: string };
export type OpcionsVei = Record<Exclude<keyof SeleccioVei, "nom">, readonly OpcioVei[]>;

export interface CreacioVei {
  disponible: boolean;
  opcions: OpcionsVei;
  maxNom: number;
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
  /** Si el backend pot analitzar propostes lliures (cal la IA). */
  propostes?: { disponible: boolean; motiu?: string };
  creacioVei?: CreacioVei;
  /** «💡 Prova la teva idea»: només hi és si el backend té `FEATURE_SIMULADOR` activat i IA. */
  simulador?: { disponible: boolean; maxProblema?: number; maxSolucio?: number };
}

// --- POST /api/decision ---

export type IndicatorValues = Record<ImpactIndicatorId, number>;

/** Estat de la partida: es rep amb cada decisió i s'envia amb la següent. */
export interface GameState {
  indicadors: IndicatorValues;
  satisfaccio: Record<string, number>;
}

// --- Partida amb l'arbre de decisions ---

/** Opció generada a partir de la proposta lliure, tal com es desa a l'historial. */
export interface PropostaGuardada {
  original: string;
  text: string;
  etiquetes: string[];
  impactesBase: Record<ImpactIndicatorId, number>;
}

export interface JugadaApi {
  situacioId: string;
  opcioId: string;
  ajustos: Record<string, number>;
  proposta?: PropostaGuardada;
}

/** Estat de la proposta lliure en una situació. */
export interface EstatProposta {
  intentsInvalids: number;
  bloquejada: boolean;
}

/** El que l'app guarda de la partida i envia a cada petició. */
export interface PartidaApi {
  llavor: number;
  historial: JugadaApi[];
  vei?: VeiPersonalitzat;
  propostes?: Record<string, EstatProposta>;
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

/** La situació i l'opció triada o la proposta lliure del jugador. */
export type DecisionRequest = { partida: PartidaApi; situacioId: string } & (
  | { opcioId: string }
  | { freeText: string }
);

export interface PropostaApi {
  original: string;
  text: string;
  interpretacio: string;
  viabilitat: "alta" | "mitjana" | "baixa";
  motiuViabilitat: string;
  justificacio: Record<ImpactIndicatorId, string>;
  etiquetes: string[];
  avisos: string[];
}

export type TipusInvalidacio = "ofensiva" | "manipulacio" | "delegacio" | "foraDeTema";

export interface InvalidacioApi {
  tipus: TipusInvalidacio;
  titol: string;
  motiu: string;
  pista?: string;
  recordatori?: string;
  bloquejada: boolean;
  intentsRestants: number;
}

/** Proposta lliure que no compta: no s'ha jugat el torn. */
export interface PropostaInvalidada {
  invalidacio: InvalidacioApi;
  partida: PartidaApi;
}

// --- POST /api/simular («💡 Prova la teva idea») ---

/** Un sol torn sense partida: té la forma d'una decisió perquè es pugui mostrar a la pantalla de reaccions. */
export interface SimulacioApi extends Omit<DecisionResult, "partida" | "seguent"> {
  /** La situació que ha escrit la IA a partir del problema, amb la solució com a única opció. */
  situacio: Scenario;
  problema: string;
  proposta: PropostaApi;
}

/** Els textos del pop-up; els intents que queden els compta l'app, perquè no hi ha partida. */
export interface SimulacioInvalidada {
  invalidacio: Omit<InvalidacioApi, "bloquejada" | "intentsRestants">;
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
  canvisSatisfaccio?: Record<string, number>;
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
  satisfaccio: {
    abans: number;
    despres: number;
    canvi: number;
    perPesos: number;
    /** Part que surt de l'impacte directe de la mesura sobre el perfil. */
    perDirecte?: number;
    perAjust: number;
  };
}

export type FallbackReason =
  | "mode-reserva"
  | "sense-proveidor"
  | "temps-esgotat"
  | "error-proveidor"
  | "ia-saturada"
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
  /** Si la decisió era una proposta lliure. */
  proposta?: PropostaApi;
  /** Introducció de la situació següent, si arriba per una decisió antiga (demanada en paral·lel). */
  introduccioSeguent?: Introduccio;
}
