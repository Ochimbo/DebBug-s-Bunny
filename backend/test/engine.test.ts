import { describe, expect, it } from "vitest";
import {
  applyImpacts,
  applySatisfaction,
  computeConvivencia,
  effectiveImpacts,
  initialState,
  perceivedImpacts,
  relativeImpacts,
  resolveTurn,
  satisfactionDelta,
  zeroImpacts,
  type GameState,
  type IndicatorValues,
} from "../src/engine/index.js";
import {
  EXAMPLE_AJUSTOS,
  EXAMPLE_IMPACTS,
  INDICATORS,
  PESOS,
  PROFILE_IDS,
  PROFILES,
} from "./fixtures.js";

const AT_50: IndicatorValues = {
  descans: 50,
  accessibilitat: 50,
  economia: 50,
  vidaSocial: 50,
  espaiCuidat: 50,
  seguretat: 50,
};

describe("effectiveImpacts", () => {
  it("posa tots els impactes a 0 si la resposta no és vàlida", () => {
    expect(effectiveImpacts(EXAMPLE_IMPACTS, false)).toEqual(zeroImpacts());
  });

  it("arrodoneix i limita els impactes a −2…+2", () => {
    const impacts = { descans: 3, accessibilitat: -5, economia: 1.4, vidaSocial: -0.4, espaiCuidat: -1, seguretat: 0 };

    expect(effectiveImpacts(impacts, true)).toEqual({
      descans: 2,
      accessibilitat: -2,
      economia: 1,
      vidaSocial: 0,
      espaiCuidat: -1,
      seguretat: 0,
    });
  });

  it("tracta com a 0 un impacte que no és un número finit", () => {
    const impacts = { ...EXAMPLE_IMPACTS, descans: Number.NaN, economia: Number.POSITIVE_INFINITY };

    expect(effectiveImpacts(impacts, true)).toMatchObject({ descans: 0, economia: 0 });
  });
});

describe("applyImpacts", () => {
  it("mou cada indicador 5 punts per punt d'impacte", () => {
    expect(applyImpacts(AT_50, EXAMPLE_IMPACTS)).toEqual({
      descans: 60,
      accessibilitat: 55,
      economia: 40,
      vidaSocial: 40,
      espaiCuidat: 55,
      seguretat: 50,
    });
  });

  it("manté els indicadors entre 0 i 100", () => {
    const values = { ...AT_50, descans: 98, economia: 3 };

    const result = applyImpacts(values, { ...zeroImpacts(), descans: 2, economia: -2 });

    expect(result.descans).toBe(100);
    expect(result.economia).toBe(0);
  });

  it("no modifica els valors d'entrada", () => {
    const values = { ...AT_50 };

    applyImpacts(values, EXAMPLE_IMPACTS);

    expect(values).toEqual(AT_50);
  });
});

describe("satisfactionDelta", () => {
  it("suma els impactes ponderats pels pesos del perfil, ×5 punts", () => {
    // veïna: 3·2 + 1·1 + 1·(−2) + 1·(−2) + 2·1 = 5 → 25 punts
    expect(satisfactionDelta(PESOS.veina, EXAMPLE_IMPACTS, 0)).toEqual({
      perPesos: 25,
      perDirecte: 0,
      perAjust: 0,
      total: 25,
    });
    // jove: 1·2 + 1·1 + 1·(−2) + 3·(−2) + 1·1 = −4 → −20 punts
    expect(satisfactionDelta(PESOS.jove, EXAMPLE_IMPACTS, 0).total).toBe(-20);
  });

  it("afegeix l'ajust de la IA ×5 punts", () => {
    expect(satisfactionDelta(PESOS.veina, EXAMPLE_IMPACTS, 1)).toEqual({
      perPesos: 25,
      perDirecte: 0,
      perAjust: 5,
      total: 30,
    });
    expect(satisfactionDelta(PESOS.comerciant, EXAMPLE_IMPACTS, -1).total).toBe(-30);
  });

  it("limita l'ajust a −1…+1", () => {
    expect(satisfactionDelta(PESOS.veina, zeroImpacts(), 7).perAjust).toBe(5);
    expect(satisfactionDelta(PESOS.veina, zeroImpacts(), -3).perAjust).toBe(-5);
  });
});

describe("applySatisfaction", () => {
  it("aplica el canvi i manté la satisfacció entre 0 i 100", () => {
    expect(applySatisfaction(50, -5)).toBe(45);
    expect(applySatisfaction(90, 25)).toBe(100);
    expect(applySatisfaction(10, -30)).toBe(0);
  });
});

describe("computeConvivencia", () => {
  it("és la mitjana si tothom està igual i ningú per sota de 25", () => {
    expect(computeConvivencia([50, 50, 50, 50, 50])).toEqual({
      valor: 50,
      mitjana: 50,
      desviacio: 0,
      penalitzacioDesviacio: 0,
      perfilsDescontents: 0,
      penalitzacioDescontents: 0,
    });
  });

  it("resta la meitat de la desviació típica i 10 punts per perfil per sota de 25", () => {
    // mitjana 59; desviació 28,9 → −14,4; la comerciant (20) és per sota de 25 → −10
    expect(computeConvivencia([75, 30, 20, 95, 75])).toEqual({
      valor: 35,
      mitjana: 59,
      desviacio: 28.9,
      penalitzacioDesviacio: 14.4,
      perfilsDescontents: 1,
      penalitzacioDescontents: 10,
    });
  });

  it("no baixa mai de 0", () => {
    expect(computeConvivencia([0, 0, 0, 100, 100]).valor).toBe(0);
  });

  it("dona menys convivència a una plaça desigual que a una d'equilibrada amb la mateixa mitjana", () => {
    const equilibrada = computeConvivencia([60, 60, 60, 60, 60]);
    const desigual = computeConvivencia([90, 90, 60, 30, 30]);

    expect(desigual.valor).toBeLessThan(equilibrada.valor);
  });
});

describe("initialState", () => {
  it("parteix dels valors inicials dels indicadors i d'una satisfacció de 50 per perfil", () => {
    expect(initialState(INDICATORS, PROFILES)).toEqual({
      indicadors: AT_50,
      satisfaccio: { veina: 50, jove: 50, comerciant: 50, gran: 50, mobilitatReduida: 50 },
    });
  });
});

describe("resolveTurn", () => {
  const start = (): GameState => initialState(INDICATORS, PROFILES);
  const exampleTurn = { valida: true, impactes: EXAMPLE_IMPACTS, ajustos: EXAMPLE_AJUSTOS };

  it("calcula indicadors, satisfacció per perfil i convivència de l'exemple 1", () => {
    const result = resolveTurn(start(), exampleTurn, PROFILES);

    expect(result.indicadors.abans).toEqual(AT_50);
    expect(result.indicadors.despres).toEqual({
      descans: 60,
      accessibilitat: 55,
      economia: 40,
      vidaSocial: 40,
      espaiCuidat: 55,
      seguretat: 50,
    });
    expect(result.satisfaccio.map((s) => [s.perfil, s.abans, s.despres, s.canvi])).toEqual([
      // Sense límit, la comerciant baixaria 30 i la persona gran pujaria 45: cap decisió no mou més de 25 punts.
      ["veina", 50, 75, 25],
      ["jove", 50, 30, -20],
      ["comerciant", 50, 25, -25],
      ["gran", 50, 75, 25],
      ["mobilitatReduida", 50, 75, 25],
    ]);
    expect(result.satisfaccio[2]).toMatchObject({ perPesos: -25, perAjust: -5 });
    expect(result.convivencia.abans.valor).toBe(50);
    expect(result.convivencia.despres.valor).toBe(44);
  });

  it("oblida una part de la satisfacció abans de sumar la decisió nova", () => {
    const first = resolveTurn(start(), exampleTurn, PROFILES);
    const neutral = { valida: true, impactes: zeroImpacts(), ajustos: {} };
    const second = resolveTurn(first.estat, neutral, PROFILES);

    // Veïna: 75 → 50 + (75 − 50) × 0,8 = 70, sense impactes ni ajust.
    expect(second.satisfaccio[0]).toMatchObject({ abans: 75, despres: 70, oblit: -5 });
    // Comerciant: 25 → 30.
    expect(second.satisfaccio[2]).toMatchObject({ abans: 25, despres: 30, oblit: 5 });
  });

  it("no oblida res si la resposta no és vàlida", () => {
    const first = resolveTurn(start(), exampleTurn, PROFILES);
    const invalid = resolveTurn(first.estat, { ...exampleTurn, valida: false }, PROFILES);

    expect(invalid.satisfaccio.every((s) => s.oblit === 0 && s.canvi === 0)).toBe(true);
  });

  it("retorna el nou estat per encadenar decisions", () => {
    const first = resolveTurn(start(), exampleTurn, PROFILES);
    const second = resolveTurn(first.estat, exampleTurn, PROFILES);

    expect(second.indicadors.abans).toEqual(first.indicadors.despres);
    expect(second.estat.indicadors.descans).toBe(70);
    // Gran: 75 → oblit 70 → +45, limitat a 75 + 25 = 100. Comerciant: 25 → 30 → −30 = 0 (límit: 25 − 25).
    expect(second.estat.satisfaccio.gran).toBe(100);
    expect(second.estat.satisfaccio.comerciant).toBe(0);
  });

  it("si la resposta no és vàlida, no canvia cap número encara que la IA n'hagi posat", () => {
    const result = resolveTurn(start(), { ...exampleTurn, valida: false }, PROFILES);

    expect(result.impactes).toEqual(zeroImpacts());
    expect(result.indicadors.despres).toEqual(AT_50);
    expect(result.satisfaccio.every((s) => s.canvi === 0 && s.perAjust === 0)).toBe(true);
    expect(result.convivencia.despres.valor).toBe(50);
  });

  it("no modifica l'estat d'entrada", () => {
    const state = start();
    const snapshot = structuredClone(state);

    resolveTurn(state, exampleTurn, PROFILES);

    expect(state).toEqual(snapshot);
  });

  it("dona a cada perfil un resultat, en l'ordre dels perfils", () => {
    const result = resolveTurn(start(), exampleTurn, PROFILES);

    expect(result.satisfaccio.map((s) => s.perfil)).toEqual(PROFILE_IDS);
  });
});

describe("impacte directe relatiu (biblioteca)", () => {
  it("resta la mitjana dels perfils que en tenen: diu qui hi surt més i menys ben parat", () => {
    const relatius = relativeImpacts({ veina: 2, jove: -1, comerciant: 2, gran: 1, mobilitatReduida: 1 }, PROFILES);

    expect(relatius).toEqual({ veina: 1, jove: -2, comerciant: 1, gran: 0, mobilitatReduida: 0 });
  });

  it("un perfil sense dada val 0 i no compta per a la mitjana", () => {
    const relatius = relativeImpacts({ veina: 2, jove: 0 }, PROFILES);

    expect(relatius).toEqual({ veina: 1, jove: -1, comerciant: 0, gran: 0, mobilitatReduida: 0 });
    expect(relativeImpacts(undefined, PROFILES)).toEqual({ veina: 0, jove: 0, comerciant: 0, gran: 0, mobilitatReduida: 0 });
  });

  it("si tothom hi guanya igual, l'impacte directe no diferencia ningú", () => {
    const result = resolveTurn(
      initialState(INDICATORS, PROFILES),
      { valida: true, impactes: zeroImpacts(), ajustos: {}, impactesPerfil: { veina: 2, jove: 2, comerciant: 2, gran: 2, mobilitatReduida: 2 } },
      PROFILES,
    );

    expect(result.satisfaccio.every((s) => s.perDirecte === 0)).toBe(true);
  });

  it("mou 10 punts per punt per sobre o per sota de la mitjana", () => {
    const result = resolveTurn(
      initialState(INDICATORS, PROFILES),
      { valida: true, impactes: zeroImpacts(), ajustos: {}, impactesPerfil: { veina: 2, jove: -2, comerciant: 0, gran: 0, mobilitatReduida: 0 } },
      PROFILES,
    );

    expect(result.satisfaccio.find((s) => s.perfil === "veina")).toMatchObject({ perDirecte: 20, canvi: 20 });
    expect(result.satisfaccio.find((s) => s.perfil === "jove")).toMatchObject({ perDirecte: -20, canvi: -20 });
  });

  it("una resposta no vàlida tampoc no mou l'impacte directe", () => {
    const result = resolveTurn(
      initialState(INDICATORS, PROFILES),
      { valida: false, impactes: zeroImpacts(), ajustos: {}, impactesPerfil: { veina: 2, jove: -2 } },
      PROFILES,
    );

    expect(result.satisfaccio.every((s) => s.perDirecte === 0 && s.canvi === 0)).toBe(true);
  });
});

describe("referència: el que es podia haver fet", () => {
  it("resta la meitat de la mitjana de les opcions a l'impacte que viuen els perfils", () => {
    const referencia = { ...zeroImpacts(), descans: 2, economia: -1 };

    expect(perceivedImpacts({ ...zeroImpacts(), descans: 2, economia: 1 }, referencia)).toMatchObject({
      descans: 1,
      economia: 1.5,
      vidaSocial: 0,
    });
    expect(perceivedImpacts(EXAMPLE_IMPACTS, undefined)).toEqual(EXAMPLE_IMPACTS);
  });

  it("els indicadors es mouen amb l'impacte sencer; només canvia la satisfacció", () => {
    const start = initialState(INDICATORS, PROFILES);
    const sense = resolveTurn(start, { valida: true, impactes: EXAMPLE_IMPACTS, ajustos: {} }, PROFILES);
    const amb = resolveTurn(start, { valida: true, impactes: EXAMPLE_IMPACTS, ajustos: {}, referencia: EXAMPLE_IMPACTS }, PROFILES);

    expect(amb.indicadors.despres).toEqual(sense.indicadors.despres);
    // Triar just la mitjana: la satisfacció es mou la meitat.
    for (const [i, s] of amb.satisfaccio.entries()) {
      expect(s.perPesos).toBe(Math.round(sense.satisfaccio[i]!.perPesos / 2) + 0);
    }
  });
});


describe("límit de canvi per decisió", () => {
  const start = (): GameState => initialState(INDICATORS, PROFILES);
  const exampleTurn = { valida: true, impactes: EXAMPLE_IMPACTS, ajustos: EXAMPLE_AJUSTOS };

  it("cap perfil no es mou més de MAX_CANVI_PER_DECISIO punts en una decisió", () => {
    const result = resolveTurn(start(), exampleTurn, PROFILES);

    expect(result.satisfaccio.map((s) => [s.perfil, s.canvi])).toEqual([
      ["veina", 25],
      ["jove", -20],
      ["comerciant", -25],
      ["gran", 25],
      ["mobilitatReduida", 25],
    ]);
    // Les parts del càlcul es conserven senceres: només se'n limita l'efecte.
    expect(result.satisfaccio[3]).toMatchObject({ total: 45 });
  });

  it("també limita el canvi quan l'oblit i la decisió van en el mateix sentit", () => {
    const alt: GameState = { ...start(), satisfaccio: { ...start().satisfaccio, comerciant: 90 } };
    const result = resolveTurn(alt, exampleTurn, PROFILES);

    expect(result.satisfaccio.find((s) => s.perfil === "comerciant")).toMatchObject({ abans: 90, despres: 65, canvi: -25 });
  });

  it("no toca els canvis petits", () => {
    const result = resolveTurn(
      start(),
      { valida: true, impactes: zeroImpacts(), ajustos: {}, impactesPerfil: { veina: 1, jove: 0, comerciant: 0, gran: 0, mobilitatReduida: 0 } },
      PROFILES,
    );

    expect(result.satisfaccio.find((s) => s.perfil === "veina")?.canvi).toBe(8);
  });
});
