import type { DecisionResult, GameState } from "../api/types";

/** Flux de la partida: perfils → situació → reaccions → situació següent… */

export interface Jugada {
  situacioId: string;
  resposta: string;
  resultat: DecisionResult;
}

export type Pantalla =
  | { nom: "perfils" }
  | { nom: "situacio"; index: number; enviant: boolean; error?: string }
  | { nom: "reaccions"; index: number; resposta: string; resultat: DecisionResult };

export interface FlowState {
  pantalla: Pantalla;
  /** Estat que torna el backend; s'envia amb la decisió següent. */
  estat?: GameState;
  jugades: Jugada[];
}

export type FlowAction =
  | { type: "comencar" }
  | { type: "enviar" }
  | { type: "resposta"; situacioId: string; resposta: string; resultat: DecisionResult }
  | { type: "error"; message: string }
  | { type: "seguent"; totalSituacions: number }
  | { type: "reiniciar" };

export const initialFlow: FlowState = { pantalla: { nom: "perfils" }, jugades: [] };

const situacio = (index: number): Pantalla => ({ nom: "situacio", index, enviant: false });

/** Les accions que no toquen en la pantalla actual s'ignoren (p. ex. una resposta que arriba tard). */
export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  const { pantalla } = state;
  switch (action.type) {
    case "comencar":
      return { ...initialFlow, pantalla: situacio(0) };
    case "reiniciar":
      return initialFlow;
    case "enviar":
      if (pantalla.nom !== "situacio" || pantalla.enviant) return state;
      return { ...state, pantalla: { nom: "situacio", index: pantalla.index, enviant: true } };
    case "error":
      if (pantalla.nom !== "situacio" || !pantalla.enviant) return state;
      return { ...state, pantalla: { ...pantalla, enviant: false, error: action.message } };
    case "resposta":
      if (pantalla.nom !== "situacio" || !pantalla.enviant) return state;
      return {
        pantalla: {
          nom: "reaccions",
          index: pantalla.index,
          resposta: action.resposta,
          resultat: action.resultat,
        },
        estat: action.resultat.estat,
        jugades: [
          ...state.jugades,
          { situacioId: action.situacioId, resposta: action.resposta, resultat: action.resultat },
        ],
      };
    case "seguent":
      if (pantalla.nom !== "reaccions") return state;
      return pantalla.index + 1 < action.totalSituacions
        ? { ...state, pantalla: situacio(pantalla.index + 1) }
        : initialFlow;
  }
}
