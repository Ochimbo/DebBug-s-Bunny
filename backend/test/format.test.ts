import { describe, expect, it } from "vitest";
import { buildFallbackOutput } from "../src/ai/reactions.js";
import { createDecider } from "../src/decision.js";
import { formatDecision, renderTable, signed, wrapText } from "../src/scripts/format.js";
import { INDICATORS, PROFILES } from "./fixtures.js";

describe("wrapText", () => {
  it("talla per paraules sense passar de l'amplada", () => {
    expect(wrapText("La plaça queda en silenci molt aviat", 12)).toEqual([
      "La plaça",
      "queda en",
      "silenci molt",
      "aviat",
    ]);
  });

  it("respecta els salts de línia i talla les paraules massa llargues", () => {
    expect(wrapText("Núria\nVeïna", 10)).toEqual(["Núria", "Veïna"]);
    expect(wrapText("abcdefghij", 4)).toEqual(["abcd", "efgh", "ij"]);
  });
});

describe("renderTable", () => {
  it("fa totes les línies de la mateixa amplada", () => {
    const table = renderTable(["Perfil", "Opinió"], [8, 12], [["Núria", "Per fi podré dormir tranquil·la"]]);
    const widths = new Set(table.split("\n").map((line) => [...line].length));

    expect(widths.size).toBe(1);
    expect(table).toContain("tranquil·la");
  });
});

describe("formatDecision", () => {
  it("mostra la consequència, cada perfil, els indicadors i la convivència", async () => {
    const decide = createDecider({
      content: { perfils: PROFILES, indicadors: INDICATORS, situacions: [] },
      reactions: {
        request: async () => ({
          source: "reserva",
          motiu: "sense-proveidor",
          sortida: buildFallbackOutput(PROFILES),
        }),
      },
    });
    const result = await decide({ situacio: "Soroll", resposta: "Tancar a les 22 h" });

    const text = formatDecision(result, {
      situacio: "Soroll",
      resposta: "Tancar a les 22 h",
      ai: { mode: "ia", provider: null, model: null },
      indicadors: INDICATORS,
      timeoutMs: 12_000,
      width: 100,
    });

    expect(text).toContain("RESPOSTA DE RESERVA");
    expect(text).toContain("QUÈ PASSA A LA PLAÇA");
    for (const profile of PROFILES) expect(text).toContain(profile.nom);
    expect(text).toContain("INDICADORS");
    expect(text).toContain("CONVIVÈNCIA");
    expect(text).toContain("50 → 50 (0)");
  });

  it("posa signe als canvis positius", () => {
    expect([signed(5), signed(0), signed(-5)]).toEqual(["+5", "0", "-5"]);
  });
});
