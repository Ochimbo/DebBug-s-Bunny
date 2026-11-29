import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { canviLabel, canviText, comparaBranca, estatAnim, fraseBranca, parteixDescripcio, signed, tendencia } from "./format.ts";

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

describe("comparació de branques", () => {
  it("diu com hauria acabat cada perfil respecte del resultat real", () => {
    const perfils = [
      { id: "veina", nom: "Núria" },
      { id: "gran", nom: "Rosa" },
    ];

    assert.deepEqual(comparaBranca(perfils, { veina: 25, gran: 10 }, { veina: 45, gran: 40 }), [
      { perfil: "veina", nom: "Núria", real: 25, branca: 45, diferencia: 20 },
      { perfil: "gran", nom: "Rosa", real: 10, branca: 40, diferencia: 30 },
    ]);
  });

  it("escriu la frase de la branca", () => {
    assert.equal(
      fraseBranca("Ampliar-lo només divendres i dissabte", 48, 18),
      "Si haguessis triat «Ampliar-lo només divendres i dissabte»: convivència 48 en lloc de 18",
    );
  });
});

describe("estat d'ànim", () => {
  it("passa de descontent a content segons la satisfacció", () => {
    assert.deepEqual([estatAnim(0), estatAnim(39), estatAnim(40), estatAnim(50), estatAnim(59), estatAnim(60), estatAnim(100)], [
      "trist",
      "trist",
      "neutre",
      "neutre",
      "neutre",
      "content",
      "content",
    ]);
  });
});

describe("descripció de la fitxa", () => {
  it("no parteix les descripcions curtes", () => {
    assert.deepEqual(parteixDescripcio("Veïna de 44 anys."), { visible: "Veïna de 44 anys.", resta: "" });
  });

  it("deixa a la vista les frases que hi caben i la resta per a «Més detalls»", () => {
    const text = "Primera frase curta. Segona frase també curta. " + "Una tercera frase molt llarga que ja no hi cap. ".repeat(3);
    const { visible, resta } = parteixDescripcio(text, 60);
    assert.equal(visible, "Primera frase curta. Segona frase també curta.");
    assert.ok(resta.startsWith("Una tercera frase"));
  });

  it("talla per una paraula si la primera frase ja és massa llarga", () => {
    const { visible, resta } = parteixDescripcio("paraula ".repeat(40), 30);
    assert.ok(visible.endsWith("…") && visible.length <= 31);
    assert.ok(resta.startsWith("…"));
  });
});
