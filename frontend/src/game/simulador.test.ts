import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { SimulacioApi, SimulacioInvalidada } from "../api/types.ts";
import { ambIntents, comADecisio, MAX_INTENTS_SIMULADOR, potSimular } from "./simulador.ts";

const invalida = (tipus: SimulacioInvalidada["invalidacio"]["tipus"]): SimulacioInvalidada => ({
  invalidacio: { tipus, titol: "Títol", motiu: "Motiu." },
});

describe("simulador: el mateix pop-up que la proposta lliure", () => {
  it("una idea ofensiva o una manipulació bloquegen de seguida", () => {
    for (const tipus of ["ofensiva", "manipulacio"] as const) {
      const { invalidacio, intentsInvalids } = ambIntents(invalida(tipus), 0);
      assert.equal(invalidacio.bloquejada, true);
      assert.equal(invalidacio.intentsRestants, 0);
      assert.equal(intentsInvalids, MAX_INTENTS_SIMULADOR);
    }
  });

  it("delegar o sortir del tema deixa tornar-ho a provar fins a 3 vegades seguides", () => {
    const primera = ambIntents(invalida("foraDeTema"), 0);
    assert.deepEqual([primera.invalidacio.bloquejada, primera.invalidacio.intentsRestants], [false, 2]);
    const segona = ambIntents(invalida("delegacio"), primera.intentsInvalids);
    assert.deepEqual([segona.invalidacio.bloquejada, segona.invalidacio.intentsRestants], [false, 1]);
    const tercera = ambIntents(invalida("foraDeTema"), segona.intentsInvalids);
    assert.equal(tercera.invalidacio.bloquejada, true);
  });

  it("només deixa enviar amb els dos camps prou llargs i sense bloqueig", () => {
    assert.equal(potSimular("La plaça és buida", "Fer-hi activitats", 0), true);
    assert.equal(potSimular("Buida", "Fer-hi activitats", 0), false);
    assert.equal(potSimular("La plaça és buida", "Res", 0), false);
    assert.equal(potSimular("La plaça és buida", "Fer-hi activitats", MAX_INTENTS_SIMULADOR), false);
  });

  it("la simulació es mostra com una decisió sense partida ni situació següent", () => {
    const decisio = comADecisio({ consequencia: "Passa una cosa." } as SimulacioApi);
    assert.deepEqual(decisio.partida, { llavor: 0, historial: [] });
    assert.equal(decisio.seguent, null);
    assert.equal(decisio.consequencia, "Passa una cosa.");
  });
});
