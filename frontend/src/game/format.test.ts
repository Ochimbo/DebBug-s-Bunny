import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canviLabel, canviText, signed, tendencia } from "./format.ts";

describe("format dels canvis", () => {
  it("posa signe als números positius", () => {
    assert.deepEqual([signed(5), signed(0), signed(-5)], ["+5", "0", "-5"]);
  });

  it("diu si un valor puja, baixa o es queda igual", () => {
    assert.deepEqual([tendencia(3), tendencia(0), tendencia(-1)], ["puja", "igual", "baixa"]);
  });

  it("escriu el canvi amb fletxa i signe", () => {
    assert.equal(canviText(50, 75), "50 → 75 (+25)");
    assert.equal(canviText(50, 50), "50 → 50 (=)");
  });

  it("dona una etiqueta llegible per a lectors de pantalla", () => {
    assert.equal(canviLabel("Descans", 50, 60), "Descans: puja de 50 a 60");
    assert.equal(canviLabel("Economia", 50, 40), "Economia: baixa de 50 a 40");
    assert.equal(canviLabel("Vida social", 50, 50), "Vida social: es queda a 50");
  });
});
