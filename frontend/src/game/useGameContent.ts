import { useCallback, useEffect, useState } from "react";
import { fetchGame } from "../api/client";
import type { GameContent } from "../api/types";
import { ambReintents } from "./reintenta";

export type GameContentState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; content: GameContent };

/** Carrega el contingut del joc des del backend i permet reintentar-ho. */
export function useGameContent(): { state: GameContentState; reload: () => void } {
  const [state, setState] = useState<GameContentState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    // Es demana mentre es veu la intro. Si el backend encara no respon (p. ex. perquè encara arrenca),
    // es torna a provar sol unes quantes vegades abans de mostrar l'error.
    ambReintents(fetchGame, { cancelat: () => cancelled })
      .then((content) => {
        if (!cancelled) setState({ status: "ready", content });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : "Error desconegut.";
          setState({ status: "error", message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, reload };
}
