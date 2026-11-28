import type {
  DecisionResult,
  EstatPartida,
  InvalidacioApi,
  PartidaApi,
  PropostaInvalidada,
  ResumApi,
  SeguentApi,
  VeiPersonalitzat,
} from "../api/types";

/**
 * Flux de la partida: perfils → (inici) → situació → reaccions → situació següent… → final.
 * Quina situació toca ho decideix el backend (mandat a l'atzar i diferits).
 */

export type Pantalla =
  | { nom: "perfils" }
  | { nom: "inici"; vei?: VeiPersonalitzat; error?: string }
  | { nom: "situacio"; seguent: SeguentApi; enviant: boolean; error?: string; invalidacio?: InvalidacioApi }
  | { nom: "reaccions"; seguent: SeguentApi; resposta: string; resultat: DecisionResult }
  | { nom: "final"; resum?: ResumApi; error?: string };

export interface FlowState {
  pantalla: Pantalla;
  /** La partida que retorna el backend s'envia amb cada petició. */
  partida?: PartidaApi;
}

export type FlowAction =
  | { type: "comencar"; vei?: VeiPersonalitzat }
  | { type: "iniciada"; estat: EstatPartida }
  | { type: "errorInici"; message: string }
  | { type: "enviar" }
  | { type: "resposta"; resposta: string; resultat: DecisionResult }
  | { type: "error"; message: string }
  /** La proposta lliure no compta: es torna a la mateixa situació amb el pop-up. */
  | { type: "invalidada"; resultat: PropostaInvalidada }
  | { type: "tancaInvalidacio" }
  | { type: "seguent" }
  | { type: "resum"; resum: ResumApi }
  | { type: "errorResum"; message: string }
  | { type: "reiniciar" };

export const initialFlow: FlowState = { pantalla: { nom: "perfils" } };

const situacio = (seguent: SeguentApi): Pantalla => ({ nom: "situacio", seguent, enviant: false });
const continua = (seguent: SeguentApi | null): Pantalla => (seguent ? situacio(seguent) : { nom: "final" });

/** Les accions que no toquen en la pantalla actual s'ignoren (p. ex. una resposta que arriba tard). */
export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  const { pantalla } = state;
  switch (action.type) {
    case "comencar":
      return { pantalla: { nom: "inici", ...(action.vei ? { vei: action.vei } : {}) } };
    case "reiniciar":
      return initialFlow;
    case "iniciada":
      if (pantalla.nom !== "inici") return state;
      return { pantalla: continua(action.estat.seguent), partida: action.estat.partida };
    case "errorInici":
      if (pantalla.nom !== "inici") return state;
      return { ...state, pantalla: { ...pantalla, error: action.message } };
    case "enviar":
      if (pantalla.nom !== "situacio" || pantalla.enviant) return state;
      return { ...state, pantalla: { nom: "situacio", seguent: pantalla.seguent, enviant: true } };
    case "invalidada":
      if (pantalla.nom !== "situacio" || !pantalla.enviant) return state;
      return {
        pantalla: { nom: "situacio", seguent: pantalla.seguent, enviant: false, invalidacio: action.resultat.invalidacio },
        partida: action.resultat.partida,
      };
    case "tancaInvalidacio":
      if (pantalla.nom !== "situacio" || !pantalla.invalidacio) return state;
      return { ...state, pantalla: { nom: "situacio", seguent: pantalla.seguent, enviant: false } };
    case "error":
      if (pantalla.nom !== "situacio" || !pantalla.enviant) return state;
      return { ...state, pantalla: { ...pantalla, enviant: false, error: action.message } };
    case "resposta":
      if (pantalla.nom !== "situacio" || !pantalla.enviant) return state;
      return {
        pantalla: {
          nom: "reaccions",
          seguent: pantalla.seguent,
          resposta: action.resposta,
          resultat: action.resultat,
        },
        partida: action.resultat.partida,
      };
    case "seguent":
      if (pantalla.nom !== "reaccions") return state;
      return { ...state, pantalla: continua(pantalla.resultat.seguent) };
    case "resum":
      if (pantalla.nom !== "final") return state;
      return { ...state, pantalla: { nom: "final", resum: action.resum } };
    case "errorResum":
      if (pantalla.nom !== "final") return state;
      return { ...state, pantalla: { nom: "final", error: action.message } };
  }
}
