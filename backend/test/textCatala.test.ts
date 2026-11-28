import { describe, expect, it } from "vitest";
import { netejaApostrof } from "../src/ai/textCatala.js";

describe("netejaApostrof", () => {
  it("corregeix pronoms febles apostrofats davant de consonant", () => {
    expect(netejaApostrof("Això m'costarà molt.")).toBe("Això em costarà molt.");
    expect(netejaApostrof("M'costarà un esforç.")).toBe("Em costarà un esforç.");
    expect(netejaApostrof("No t'diguis res.")).toBe("No et diguis res.");
    expect(netejaApostrof("Cal n'parlar amb calma.")).toBe("Cal en parlar amb calma.");
  });

  it("normalitza apòstrofs tipogràfics corbs", () => {
    expect(netejaApostrof("Això m’costarà i l’arbre és alt.")).toBe(
      "Això em costarà i l'arbre és alt.",
    );
  });

  it("respecta apostrofacions correctes davant de vocal o h", () => {
    expect(netejaApostrof("Això m'agrada i l'home arriba.")).toBe(
      "Això m'agrada i l'home arriba.",
    );
    expect(netejaApostrof("No em diguis que no t'espera.")).toBe(
      "No em diguis que no t'espera.",
    );
    expect(netejaApostrof("Ens n'hem d'anar i s'hauria de veure.")).toBe(
      "Ens n'hem d'anar i s'hauria de veure.",
    );
  });

  it("retorna cadenes buides o sense canvis sense alterar-les", () => {
    expect(netejaApostrof("")).toBe("");
    expect(netejaApostrof("Tot correcte aquí.")).toBe("Tot correcte aquí.");
  });
});