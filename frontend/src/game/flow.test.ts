import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DecisionResult, PartidaApi, ResumApi, SeguentApi } from "../api/types.ts";
import { flowReducer, initialFlow, type FlowAction, type FlowState } from "./flow.ts";

const PARTIDA_0: PartidaApi = { llavor: 7, historial: [] };
const PARTIDA_1: PartidaApi = {
  llavor: 7,
  historial: [{ situacioId: "situacio-2", opcioId: "b", ajustos: {} }],
};
const PRIMERA: SeguentApi = { torn: 1, torns: 4, situacioId: "situacio-2" };
const SEGONA: SeguentApi = { torn: 2, torns: 4, situacioId: "situacio-16" };

const resultat = (seguent: SeguentApi | null) =>
  ({ source: "ia", consequencia: "Silenci.", partida: PARTIDA_1, seguent, regles: [] }) as unknown as DecisionResult;

const iniciada: FlowAction = { type: "iniciada", estat: { partida: PARTIDA_0, seguent: PRIMERA } };
const resposta = (seguent: SeguentApi | null): FlowAction => ({
  type: "resposta",
  resposta: "Ampliar l'horari cada dia",
  resultat: resultat(seguent),
});

function run(...actions: FlowAction[]): FlowState {
  return actions.reduce(flowReducer, initialFlow);
}

describe("flowReducer", () => {
  it("comença a la pantalla de perfils i, en començar, espera la primera situació", () => {
    assert.equal(initialFlow.pantalla.nom, "perfils");
    assert.deepEqual(run({ type: "comencar" }).pantalla, { nom: "inici" });
  });

  it("mostra la situació que diu el backend i en guarda la partida", () => {
    const state = run({ type: "comencar" }, iniciada);

    assert.deepEqual(state.pantalla, { nom: "situacio", seguent: PRIMERA, enviant: false });
    assert.deepEqual(state.partida, PARTIDA_0);
  });

  it("si no es pot començar, ho diu i deixa tornar-ho a provar", () => {
    const state = run({ type: "comencar" }, { type: "errorInici", message: "No respon" });

    assert.deepEqual(state.pantalla, { nom: "inici", error: "No respon" });
    assert.deepEqual(flowReducer(state, { type: "comencar" }).pantalla, { nom: "inici" });
  });

  it("en enviar marca que espera i, amb la resposta, mostra les reaccions i guarda la partida nova", () => {
    const enviant = run({ type: "comencar" }, iniciada, { type: "enviar" });
    assert.deepEqual(enviant.pantalla, { nom: "situacio", seguent: PRIMERA, enviant: true });

    const state = flowReducer(enviant, resposta(SEGONA));

    assert.equal(state.pantalla.nom, "reaccions");
    assert.deepEqual(state.partida, PARTIDA_1);
  });

  it("si falla l'enviament, torna a la situació amb el missatge d'error", () => {
    const state = run({ type: "comencar" }, iniciada, { type: "enviar" }, { type: "error", message: "No respon" });

    assert.deepEqual(state.pantalla, { nom: "situacio", seguent: PRIMERA, enviant: false, error: "No respon" });
  });

  it("passa a la situació que diu el backend", () => {
    const state = run({ type: "comencar" }, iniciada, { type: "enviar" }, resposta(SEGONA), { type: "seguent" });

    assert.deepEqual(state.pantalla, { nom: "situacio", seguent: SEGONA, enviant: false });
  });

  it("quan no hi ha situació següent, va a la pantalla final i hi posa el resum", () => {
    const final = run({ type: "comencar" }, iniciada, { type: "enviar" }, resposta(null), { type: "seguent" });
    assert.deepEqual(final.pantalla, { nom: "final" });

    const resum = { real: { convivencia: 40, satisfaccio: {} }, cami: [] } as ResumApi;
    assert.deepEqual(flowReducer(final, { type: "resum", resum }).pantalla, { nom: "final", resum });
    assert.deepEqual(flowReducer(final, { type: "errorResum", message: "Error" }).pantalla, {
      nom: "final",
      error: "Error",
    });
  });

  it("ignora una resposta que arriba quan ja no s'esperava", () => {
    const reiniciat = run({ type: "comencar" }, iniciada, { type: "enviar" }, { type: "reiniciar" });

    assert.deepEqual(flowReducer(reiniciat, resposta(SEGONA)), initialFlow);
    assert.deepEqual(flowReducer(reiniciat, iniciada), initialFlow);
  });

  it("una proposta invalidada torna a la mateixa situació amb el pop-up, i en tancar-lo desapareix", () => {
    const invalidacio = { tipus: "ofensiva", titol: "Resposta invalidada", motiu: "M.", bloquejada: true, intentsRestants: 0 } as const;
    const partida = { ...PARTIDA_0, propostes: { "situacio-2": { intentsInvalids: 1, bloquejada: true } } };

    const state = run({ type: "comencar" }, iniciada, { type: "enviar" }, { type: "invalidada", resultat: { invalidacio, partida } });

    assert.deepEqual(state.pantalla, { nom: "situacio", seguent: PRIMERA, enviant: false, invalidacio });
    assert.deepEqual(state.partida, partida);
    assert.deepEqual(flowReducer(state, { type: "tancaInvalidacio" }).pantalla, { nom: "situacio", seguent: PRIMERA, enviant: false });
  });

  it("no envia dues vegades la mateixa decisió", () => {
    const enviant = run({ type: "comencar" }, iniciada, { type: "enviar" });

    assert.equal(flowReducer(enviant, { type: "enviar" }), enviant);
  });
});
