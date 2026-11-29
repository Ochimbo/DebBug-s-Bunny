import type { DecisionResult, InvalidacioApi, SimulacioApi, SimulacioInvalidada } from "../api/types";

/** Intents invàlids seguits (delegació o fora de tema) abans de bloquejar el simulador, com a la proposta lliure. */
export const MAX_INTENTS_SIMULADOR = 3;
export const MIN_PROBLEMA = 10;
export const MAX_PROBLEMA = 200;
export const MIN_SOLUCIO = 10;
export const MAX_SOLUCIO = 280;

/**
 * El pop-up de la proposta lliure necessita saber si queda bloquejat i quants intents queden. Al simulador
 * no hi ha partida que ho porti, i ho compta l'app amb les mateixes regles: ofensiva o manipulació
 * bloquegen; delegació i fora de tema deixen fins a 3 intents seguits.
 */
export function ambIntents(
  resposta: SimulacioInvalidada,
  intentsInvalids: number,
): { invalidacio: InvalidacioApi; intentsInvalids: number } {
  const greu = resposta.invalidacio.tipus === "ofensiva" || resposta.invalidacio.tipus === "manipulacio";
  const intents = intentsInvalids + 1;
  const bloquejada = greu || intents >= MAX_INTENTS_SIMULADOR;
  return {
    invalidacio: { ...resposta.invalidacio, bloquejada, intentsRestants: bloquejada ? 0 : MAX_INTENTS_SIMULADOR - intents },
    intentsInvalids: bloquejada ? MAX_INTENTS_SIMULADOR : intents,
  };
}

/** La pantalla de reaccions espera una decisió: la simulació és un torn sense partida ni situació següent. */
export function comADecisio(simulacio: SimulacioApi): DecisionResult {
  return { ...simulacio, partida: { llavor: 0, historial: [] }, seguent: null };
}

/** Es pot enviar si els dos camps tenen la llargada mínima i el simulador no està bloquejat. */
export function potSimular(problema: string, solucio: string, intentsInvalids: number): boolean {
  return (
    problema.trim().length >= MIN_PROBLEMA &&
    solucio.trim().length >= MIN_SOLUCIO &&
    intentsInvalids < MAX_INTENTS_SIMULADOR
  );
}
