import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { ambReintents, ESPERES_REINTENT_MS } from "./reintenta.ts";

/** Una crida que falla les primeres `n` vegades. */
function fallaPrimeres(n: number) {
  let crides = 0;
  return {
    get crides() {
      return crides;
    },
    intent: async () => {
      crides++;
      if (crides <= n) throw new Error(`error ${crides}`);
      return "joc";
    },
  };
}

describe("càrrega del joc amb reintents", () => {
  it("si el backend encara no respon, ho torna a provar i se'n surt", async () => {
    const esperes: number[] = [];
    const crida = fallaPrimeres(2);

    const resultat = await ambReintents(crida.intent, { dorm: async (ms) => void esperes.push(ms) });

    assert.equal(resultat, "joc");
    assert.equal(crida.crides, 3);
    assert.deepEqual(esperes, [1_000, 2_000]);
  });

  it("després de 4 intents, llança l'últim error perquè la pantalla el mostri", async () => {
    const crida = fallaPrimeres(10);

    await assert.rejects(ambReintents(crida.intent, { dorm: async () => {} }), /error 4/);
    assert.equal(crida.crides, ESPERES_REINTENT_MS.length + 1);
  });

  it("si es cancel·la (la pantalla ja no hi és), deixa de provar-ho", async () => {
    const crida = fallaPrimeres(10);
    let cancelat = false;

    await assert.rejects(
      ambReintents(crida.intent, { dorm: async () => void (cancelat = true), cancelat: () => cancelat }),
    );
    assert.equal(crida.crides, 1);
  });

  it("si va bé a la primera, no espera", async () => {
    const esperes: number[] = [];

    assert.equal(await ambReintents(async () => 1, { dorm: async (ms) => void esperes.push(ms) }), 1);
    assert.deepEqual(esperes, []);
  });
});
