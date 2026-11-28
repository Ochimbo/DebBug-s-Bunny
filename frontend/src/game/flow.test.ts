import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DecisionResult } from "../api/types.ts";
import { flowReducer, initialFlow, type FlowAction, type FlowState } from "./flow.ts";

const ESTAT = {
  indicadors: { descans: 60, accessibilitat: 55, economia: 40, vidaSocial: 40, espaiCuidat: 55 },
  satisfaccio: { veina: 75 },
};

const RESULTAT = { source: "ia", consequencia: "Silenci.", estat: ESTAT } as unknown as DecisionResult;

const resposta: FlowAction = {
  type: "resposta",
  situacioId: "soroll-placa",
  resposta: "Tancar a les 22 h",
  resultat: RESULTAT,
};

function run(...actions: FlowAction[]): FlowState {
  return actions.reduce(flowReducer, initialFlow);
}

describe("flowReducer", () => {
  it("comença a la pantalla de perfils i passa a la primera situació", () => {
    assert.equal(initialFlow.pantalla.nom, "perfils");
    assert.deepEqual(run({ type: "comencar" }).pantalla, { nom: "situacio", index: 0, enviant: false });
  });

  it("en enviar marca que espera i, amb la resposta, mostra les reaccions i guarda l'estat", () => {
    const enviant = run({ type: "comencar" }, { type: "enviar" });
    assert.deepEqual(enviant.pantalla, { nom: "situacio", index: 0, enviant: true });

    const state = flowReducer(enviant, resposta);

    assert.deepEqual(state.pantalla, {
      nom: "reaccions",
      index: 0,
      resposta: "Tancar a les 22 h",
      resultat: RESULTAT,
    });
    assert.deepEqual(state.estat, ESTAT);
    assert.equal(state.jugades.length, 1);
  });

  it("si falla l'enviament, torna a la situació amb el missatge d'error", () => {
    const state = run({ type: "comencar" }, { type: "enviar" }, { type: "error", message: "No respon" });

    assert.deepEqual(state.pantalla, { nom: "situacio", index: 0, enviant: false, error: "No respon" });
  });

  it("passa a la situació següent conservant l'estat", () => {
    const state = run({ type: "comencar" }, { type: "enviar" }, resposta, { type: "seguent", totalSituacions: 2 });

    assert.deepEqual(state.pantalla, { nom: "situacio", index: 1, enviant: false });
    assert.deepEqual(state.estat, ESTAT);
  });

  it("després de l'última situació torna a començar de zero", () => {
    const state = run({ type: "comencar" }, { type: "enviar" }, resposta, { type: "seguent", totalSituacions: 1 });

    assert.deepEqual(state, initialFlow);
  });

  it("ignora una resposta que arriba quan ja no s'esperava", () => {
    const reiniciat = run({ type: "comencar" }, { type: "enviar" }, { type: "reiniciar" });

    assert.deepEqual(flowReducer(reiniciat, resposta), initialFlow);
  });

  it("no envia dues vegades la mateixa decisió", () => {
    const enviant = run({ type: "comencar" }, { type: "enviar" });

    assert.equal(flowReducer(enviant, { type: "enviar" }), enviant);
  });
});
