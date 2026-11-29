import { useCallback, useEffect, useReducer, useState } from "react";
import { postDecision, postIntroduccio, postPartida, postResum } from "../api/client";
import type { Introduccio, VeiPersonalitzat } from "../api/types";
import { flowReducer, initialFlow } from "./flow";

/** L'opció que tria la persona que juga, o la seva proposta lliure. */
export type Decisio =
  | {
      opcioId: string;
      /** Text de l'opció, per mostrar-lo a la pantalla de reaccions. */
      resposta: string;
    }
  | { freeText: string };

const missatge = (error: unknown): string => (error instanceof Error ? error.message : "Error desconegut.");

/** Porta la partida: demana al backend quina situació toca, hi envia les decisions i en demana el resum. */
export function useJoc() {
  const [state, dispatch] = useReducer(flowReducer, initialFlow);
  const [introduccio, setIntroduccio] = useState<Introduccio | null>(null);
  /** Introducció que ja ha arribat amb la decisió anterior (el backend la demana en paral·lel). */
  const [introAvancada, setIntroAvancada] = useState<Introduccio | null>(null);
  const { pantalla, partida } = state;

  // Començar la partida: el backend en tria la llavor i la primera situació.
  const esperantInici = pantalla.nom === "inici" && !pantalla.error;
  const veiInici = pantalla.nom === "inici" ? pantalla.vei : undefined;
  useEffect(() => {
    if (!esperantInici) return;
    let cancelled = false;
    postPartida(veiInici ? { vei: veiInici } : {})
      .then((estat) => {
        if (!cancelled) dispatch({ type: "iniciada", estat });
      })
      .catch((error: unknown) => {
        if (!cancelled) dispatch({ type: "errorInici", message: missatge(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [esperantInici, veiInici]);

  // Introducció de la situació, si arriba per una decisió antiga.
  const diferitPendent =
    pantalla.nom === "situacio" && pantalla.seguent.diferit ? pantalla.seguent.situacioId : null;
  useEffect(() => {
    setIntroduccio(null);
    if (!diferitPendent || !partida) return;
    // Si ja ha arribat amb la decisió, no cal tornar-la a demanar.
    if (introAvancada?.situacioId === diferitPendent) {
      setIntroduccio(introAvancada);
      return;
    }
    let cancelled = false;
    postIntroduccio(partida)
      .then((intro) => {
        if (!cancelled) setIntroduccio(intro);
      })
      // Si falla, la pantalla ja mostra la frase de reserva del diferit.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [diferitPendent, partida, introAvancada]);

  // Resum final: camí de la partida i contrafactuals.
  const esperantResum = pantalla.nom === "final" && !pantalla.resum && !pantalla.error;
  useEffect(() => {
    if (!esperantResum || !partida) return;
    let cancelled = false;
    postResum(partida)
      .then((resum) => {
        if (!cancelled) dispatch({ type: "resum", resum });
      })
      .catch((error: unknown) => {
        if (!cancelled) dispatch({ type: "errorResum", message: missatge(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [esperantResum, partida]);

  const decidir = useCallback(
    async (decisio: Decisio) => {
      if (pantalla.nom !== "situacio" || pantalla.enviant || !partida) return;
      dispatch({ type: "enviar" });
      try {
        const base = { partida, situacioId: pantalla.seguent.situacioId };
        const resultat = await postDecision(
          "opcioId" in decisio ? { ...base, opcioId: decisio.opcioId } : { ...base, freeText: decisio.freeText },
        );
        if ("invalidacio" in resultat) {
          dispatch({ type: "invalidada", resultat });
          return;
        }
        const resposta = "opcioId" in decisio ? decisio.resposta : (resultat.proposta?.text ?? decisio.freeText);
        setIntroAvancada(resultat.introduccioSeguent ?? null);
        dispatch({ type: "resposta", resposta, resultat });
      } catch (error) {
        dispatch({ type: "error", message: missatge(error) });
      }
    },
    [pantalla, partida],
  );

  const comencar = useCallback((vei?: VeiPersonalitzat) => dispatch({ type: "comencar", vei }), []);
  const reiniciar = useCallback(() => dispatch({ type: "reiniciar" }), []);
  const seguent = useCallback(() => dispatch({ type: "seguent" }), []);
  const tancaInvalidacio = useCallback(() => dispatch({ type: "tancaInvalidacio" }), []);

  return { state, introduccio, comencar, decidir, seguent, reiniciar, tancaInvalidacio };
}
