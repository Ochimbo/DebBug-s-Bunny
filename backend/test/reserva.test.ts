import { describe, expect, it } from "vitest";
import {
  INDICADOR_EN_FRASE,
  LLINDAR_NEUTRE,
  MOTIU_RESERVA,
  indicadorDecisiu,
  motiuDelCanvi,
  opinioDeReserva,
  reaccionsDeReserva,
} from "../src/ai/reserva.js";
import { zeroImpacts, type ProfileOutcome } from "../src/engine/index.js";
import { PESOS, PROFILES } from "./fixtures.js";

const veina = PROFILES.find((p) => p.id === "veina")!;

const outcome = (canvi: Partial<ProfileOutcome>): ProfileOutcome => ({
  perfil: "veina",
  abans: 50,
  despres: 50,
  canvi: 0,
  oblit: 0,
  perPesos: 0,
  perDirecte: 0,
  perAjust: 0,
  total: 0,
  ...canvi,
});

describe("reserva viva: opinió sense IA", () => {
  it("tria l'indicador que més ha pesat per al perfil en el sentit del canvi", () => {
    const impactes = { ...zeroImpacts(), descans: -2, economia: 2 };

    expect(indicadorDecisiu(PESOS.veina, impactes, -1)).toBe("descans");
    expect(indicadorDecisiu(PESOS.comerciant, impactes, 1)).toBe("economia");
    expect(indicadorDecisiu(PESOS.veina, zeroImpacts(), 1)).toBeNull();
  });

  it("diu en quin sentit li ha anat i per què, amb força segons el canvi", () => {
    const impactes = { ...zeroImpacts(), descans: -2 };

    expect(opinioDeReserva(veina, outcome({ total: -30, perPesos: -30 }), impactes)).toBe(
      `Això em perjudica: empitjora ${INDICADOR_EN_FRASE.descans}, que és el que més em preocupa.`,
    );
    expect(opinioDeReserva(veina, outcome({ total: -10, perPesos: -10 }), impactes)).toMatch(/No em convenç/);
    expect(opinioDeReserva(veina, outcome({ total: 20, perPesos: 20 }), { ...zeroImpacts(), descans: 2 })).toMatch(
      /hi guanya el descans/,
    );
  });

  it("si el canvi és petit, no s'hi posa ni a favor ni en contra", () => {
    expect(opinioDeReserva(veina, outcome({ total: LLINDAR_NEUTRE - 1 }), zeroImpacts())).toMatch(/Ni fu ni fa/);
  });

  it("si pesa més l'impacte directe que els indicadors, parla de la gent com ell", () => {
    const text = opinioDeReserva(veina, outcome({ total: -20, perPesos: -5, perDirecte: -15 }), {
      ...zeroImpacts(),
      descans: -1,
    });

    expect(text).toBe("Aquesta mesura no pensa gaire en gent com jo.");
  });

  it("dona una reacció per perfil, sense ajust de la IA i amb el motiu de reserva", () => {
    const satisfaccio = PROFILES.map((p, i) => outcome({ perfil: p.id, total: i * 10 - 20, perPesos: i * 10 - 20 }));
    const reaccions = reaccionsDeReserva(PROFILES, satisfaccio, { ...zeroImpacts(), descans: -1, economia: 1 });

    expect(reaccions.map((r) => r.perfil)).toEqual(PROFILES.map((p) => p.id));
    expect(reaccions.every((r) => r.ajust === 0 && r.motiu === MOTIU_RESERVA)).toBe(true);
    expect(new Set(reaccions.map((r) => r.opinio)).size).toBeGreaterThan(1);
  });
});

describe("motiuDelCanvi: per què canvia la satisfacció, perquè la IA parli en el mateix sentit", () => {
  it("diu l'indicador decisiu quan els indicadors expliquen el canvi", () => {
    expect(motiuDelCanvi(veina, outcome({ total: -30, perPesos: -30 }), { ...zeroImpacts(), descans: -2 })).toBe(
      `hi perd ${INDICADOR_EN_FRASE.descans}`,
    );
  });

  it("si la mesura no li treu res però baixa, és que les altres opcions li anaven millor", () => {
    expect(motiuDelCanvi(veina, outcome({ total: -8, perPesos: -8 }), zeroImpacts())).toBe(
      "les altres opcions li anaven millor",
    );
  });

  it("parla de l'impacte directe quan pesa més, i del canvi petit com a neutre", () => {
    expect(motiuDelCanvi(veina, outcome({ total: 15, perPesos: 5, perDirecte: 10 }), zeroImpacts())).toBe(
      "la mesura el beneficia directament",
    );
    expect(motiuDelCanvi(veina, outcome({ total: 3, perPesos: 3 }), zeroImpacts())).toBe("gairebé no li canvia res");
  });
});
