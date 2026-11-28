import { useCallback, useReducer } from "react";
import { postDecision } from "../api/client";
import type { GameContent } from "../api/types";
import { flowReducer, initialFlow } from "./flow";

/** L'opció que tria la persona que juga. */
export interface Decisio {
  opcioId: string;
  /** Text de l'opció, per mostrar-lo a la pantalla de reaccions. */
  resposta: string;
}

/** Porta la partida: envia les decisions al backend i passa d'una pantalla a l'altra. */
export function useJoc(content: GameContent) {
  const [state, dispatch] = useReducer(flowReducer, initialFlow);
  const { pantalla, estat } = state;

  const decidir = useCallback(
    async ({ resposta, opcioId }: Decisio) => {
      if (pantalla.nom !== "situacio" || pantalla.enviant) return;
      const situacio = content.situacions[pantalla.index];
      if (!situacio) return;

      dispatch({ type: "enviar" });
      try {
        const resultat = await postDecision({ situacioId: situacio.id, opcioId, estat });
        dispatch({ type: "resposta", situacioId: situacio.id, resposta, resultat });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Error desconegut.";
        dispatch({ type: "error", message });
      }
    },
    [content.situacions, pantalla, estat],
  );

  const comencar = useCallback(() => dispatch({ type: "comencar" }), []);
  const reiniciar = useCallback(() => dispatch({ type: "reiniciar" }), []);
  const seguent = useCallback(
    () => dispatch({ type: "seguent", totalSituacions: content.situacions.length }),
    [content.situacions.length],
  );

  return { state, comencar, decidir, seguent, reiniciar };
}
