import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Arbre, Condicio, OpcioArbre } from "../src/content/arbre.js";
import { loadGame } from "../src/content/loadContent.js";
import {
  ArbreError,
  compleix,
  contrafactuals,
  impactesOpcio,
  reprodueix,
  simula,
  type Base,
  type Context,
  type Partida,
} from "../src/engine/arbre.js";
import { INDICATORS, PROFILES } from "./fixtures.js";

const ZERO = { descans: 0, accessibilitat: 0, economia: 0, vidaSocial: 0, espaiCuidat: 0, seguretat: 0 };

const opcio = (impactesBase: Partial<typeof ZERO>, extra: Partial<OpcioArbre> = {}): OpcioArbre => ({
  etiquetes: [],
  impactesBase: { ...ZERO, ...impactesBase },
  regles: [],
  diferits: [],
  ...extra,
});

/** Arbre de prova: 10 → 20 → 30 en ordre fix; 10A porta, dos torns després, a la 40. */
function arbreDeProva(overrides: Partial<Arbre["mandat"]> = {}, diferits10A?: OpcioArbre["diferits"]): Arbre {
  return {
    mandat: { torns: 3, aleatori: false, situacions: [10, 20, 30], ...overrides },
    situacions: [
      {
        situacio: 10,
        opcions: {
          A: opcio(
            { descans: -2 },
            { etiquetes: ["soroll"], diferits: diferits10A ?? [{ despres: 2, situacio: 40, per: "Ve de 10A." }] },
          ),
          B: opcio({ descans: 2 }, { etiquetes: ["calma"] }),
        },
      },
      {
        situacio: 20,
        opcions: {
          A: opcio(
            { economia: 1 },
            { regles: [{ si: { historialInclou: "soroll" }, aplica: { economia: -2 }, per: "Hi ha soroll." }] },
          ),
          B: opcio({ vidaSocial: 1 }),
        },
      },
      { situacio: 30, opcions: { A: opcio({ espaiCuidat: 2 }), B: opcio({ espaiCuidat: -2 }) } },
      { situacio: 40, opcions: { A: opcio({ descans: 2 }), B: opcio({ descans: -2 }) } },
    ],
  };
}

const base = (arbre: Arbre = arbreDeProva(), triggers: Base["triggers"] = []): Base => ({
  arbre,
  perfils: PROFILES,
  indicadors: INDICATORS,
  triggers,
});

const context = (overrides: Partial<Context> = {}): Context => ({
  indicadors: { descans: 50, accessibilitat: 50, economia: 50, vidaSocial: 50, espaiCuidat: 50, seguretat: 0, convivencia: 50 },
  etiquetes: new Set<string>(),
  jugades: [],
  ...overrides,
});

const jugada = (situacio: number, opcio: string) => ({ situacio, opcio, ajustos: {} });

describe("compleix", () => {
  it("compara un indicador amb menorQue i majorQue (desigualtat estricta)", () => {
    const ctx = context({ indicadors: { ...context().indicadors, descans: 40 } });

    expect(compleix({ indicador: "descans", menorQue: 45 }, ctx)).toBe(true);
    expect(compleix({ indicador: "descans", menorQue: 40 }, ctx)).toBe(false);
    expect(compleix({ indicador: "descans", majorQue: 39 }, ctx)).toBe(true);
    expect(compleix({ indicador: "descans", majorQue: 40 }, ctx)).toBe(false);
  });

  it("també mira la convivència", () => {
    const ctx = context({ indicadors: { ...context().indicadors, convivencia: 60 } });

    expect(compleix({ indicador: "convivencia", majorQue: 55 }, ctx)).toBe(true);
  });

  it("mira les etiquetes de les decisions anteriors", () => {
    const ctx = context({ etiquetes: new Set(["vorera-lliure"]) });

    expect(compleix({ historialInclou: "vorera-lliure" }, ctx)).toBe(true);
    expect(compleix({ historialInclou: "terrasses-cada-dia" }, ctx)).toBe(false);
  });

  it("mira si una situació ja s'ha jugat", () => {
    const ctx = context({ jugades: [2, 16] });

    expect(compleix({ situacioPrevia: 16 }, ctx)).toBe(true);
    expect(compleix({ situacioPrevia: 1 }, ctx)).toBe(false);
  });

  it("combina condicions amb totes i alguna, també niuades", () => {
    const ctx = context({ jugades: [1], etiquetes: new Set(["a"]) });
    const si: Condicio = { situacioPrevia: 1 };
    const no: Condicio = { historialInclou: "b" };

    expect(compleix({ totes: [si, { historialInclou: "a" }] }, ctx)).toBe(true);
    expect(compleix({ totes: [si, no] }, ctx)).toBe(false);
    expect(compleix({ alguna: [no, si] }, ctx)).toBe(true);
    expect(compleix({ alguna: [no, no] }, ctx)).toBe(false);
    expect(compleix({ totes: [si, { alguna: [no, { indicador: "economia", majorQue: 10 }] }] }, ctx)).toBe(true);
  });
});

describe("impactesOpcio", () => {
  it("suma a la base les regles que es compleixen i diu quines s'han activat", () => {
    const regla = { si: { historialInclou: "soroll" }, aplica: { economia: -1 }, per: "Hi ha soroll." };
    const altra = { si: { historialInclou: "calma" }, aplica: { descans: 2 }, per: "Hi ha calma." };

    const result = impactesOpcio(
      opcio({ economia: 1 }, { regles: [regla, altra] }),
      context({ etiquetes: new Set(["soroll"]) }),
    );

    expect(result.impactes).toEqual({ ...ZERO, economia: 0 });
    expect(result.regles).toEqual([regla]);
  });

  it("limita el resultat a −2…+2", () => {
    const regles = [{ si: { situacioPrevia: 1 }, aplica: { descans: 2, economia: -2 }, per: "Molt." }];

    const result = impactesOpcio(opcio({ descans: 2, economia: -1 }, { regles }), context({ jugades: [1] }));

    expect(result.impactes).toMatchObject({ descans: 2, economia: -2 });
  });
});

describe("simula i la cua de diferits", () => {
  const seq = (partida: Partida, b = base()) => reprodueix(b, partida).torns.map((t) => t.situacio);

  it("insereix el diferit quan toca, en lloc de la situació següent", () => {
    const sim = reprodueix(base(), { llavor: 1, historial: [jugada(10, "A"), jugada(20, "A"), jugada(40, "B")] });

    expect(sim.torns.map((t) => t.situacio)).toEqual([10, 20, 40]);
    expect(sim.torns[2]?.diferit).toEqual({ per: "Ve de 10A.", origen: { torn: 1, situacio: 10, opcio: "A" } });
    expect(sim.seguent).toBeNull();
  });

  it("aplica les regles de context amb l'historial (20A després de 10A)", () => {
    const sim = reprodueix(base(), { llavor: 1, historial: [jugada(10, "A"), jugada(20, "A")] });

    expect(sim.torns[1]?.impactes.economia).toBe(-1);
    expect(sim.torns[1]?.regles.map((r) => r.per)).toEqual(["Hi ha soroll."]);
  });

  it("diu quina és la situació següent i si ve d'un diferit", () => {
    const sim = reprodueix(base(), { llavor: 1, historial: [jugada(10, "A"), jugada(20, "B")] });

    expect(sim.seguent).toEqual({
      torn: 3,
      situacio: 40,
      diferit: { per: "Ve de 10A.", origen: { torn: 1, situacio: 10, opcio: "A" } },
    });
  });

  it("descarta el diferit si la condició no es compleix quan toca", () => {
    const b = base(
      arbreDeProva({}, [{ despres: 2, situacio: 40, si: { indicador: "descans", majorQue: 90 }, per: "Mai." }]),
    );

    expect(reprodueix(b, { llavor: 1, historial: [jugada(10, "A"), jugada(20, "A")] }).seguent?.situacio).toBe(30);
  });

  it("si dos diferits toquen el mateix torn, el segon passa al torn següent", () => {
    const arbre = arbreDeProva({ torns: 4, situacions: [10, 20, 30, 50] }, [
      { despres: 1, situacio: 40, per: "Primer." },
      { despres: 1, situacio: 30, per: "Segon." },
    ]);
    arbre.situacions.push({ situacio: 50, opcions: { A: opcio({}), B: opcio({}) } });

    const sim = reprodueix(base(arbre), {
      llavor: 1,
      historial: [jugada(10, "A"), jugada(40, "A"), jugada(30, "A")],
    });

    expect(sim.torns.map((t) => [t.situacio, t.diferit?.per])).toEqual([
      [10, undefined],
      [40, "Primer."],
      [30, "Segon."],
    ]);
  });

  it("no deixa sortir abans de l'hora una situació que és a la cua", () => {
    const b = base(arbreDeProva({}, [{ despres: 2, situacio: 20, per: "Arriba al torn 3." }]));

    expect(seq({ llavor: 1, historial: [jugada(10, "A"), jugada(30, "A"), jugada(20, "A")] }, b)).toEqual([10, 30, 20]);
  });

  it("descarta els diferits que cauen fora del mandat o cap a una situació ja jugada", () => {
    const fora = base(arbreDeProva({}, [{ despres: 5, situacio: 40, per: "Massa tard." }]));
    // Torna cap a la 10, que ja s'ha jugat (a arbre.json no es pot escriure, però el motor ho aguanta).
    const jaJugada = base(arbreDeProva({}, [{ despres: 1, situacio: 10, per: "Ja s'ha jugat." }]));
    const partida = { llavor: 1, historial: [jugada(10, "A"), jugada(20, "A"), jugada(30, "A")] };

    expect(seq(partida, fora)).toEqual([10, 20, 30]);
    expect(seq(partida, jaJugada)).toEqual([10, 20, 30]);
  });

  it("falla si l'historial no correspon a la situació que tocava o l'opció no existeix", () => {
    expect(() => reprodueix(base(), { llavor: 1, historial: [jugada(20, "A")] })).toThrow(ArbreError);
    expect(() => reprodueix(base(), { llavor: 1, historial: [jugada(10, "Z")] })).toThrow(/opció/);
  });

  it("activa els triggers amb l'estat posterior a la decisió i no repeteix la situació", () => {
    const arbre = arbreDeProva({ torns: 5, aleatori: false, situacions: [10, 20, 30, 50, 60] });
    arbre.situacions.push(
      { situacio: 50, opcions: { A: opcio({}), B: opcio({}) } },
      { situacio: 60, opcions: { A: opcio({}), B: opcio({}) } },
    );
    arbre.situacions[0]!.opcions.A = opcio(
      { economia: -2 },
      { etiquetes: ["soroll"], diferits: [{ despres: 2, situacio: 40, per: "Ve de 10A." }] },
    );
    const trigger = {
      si: { indicador: "economia", menorQue: 45 },
      per: "L'economia ha baixat.",
      situacio: 40,
    } as const;
    const b = base(arbre, [trigger]);

    const sim = reprodueix(b, {
      llavor: 1,
      historial: [jugada(10, "A"), jugada(40, "A"), jugada(20, "A"), jugada(30, "A"), jugada(50, "A")],
    });

    expect(sim.torns.map((t) => t.situacio)).toEqual([10, 40, 20, 30, 50]);
    expect(sim.torns.filter((t) => t.situacio === 40)).toHaveLength(1);
    expect(sim.seguent).toBeNull();
  });
});

describe("mandat a l'atzar", () => {
  const aleatori = base(arbreDeProva({ aleatori: true, situacions: [10, 20, 30] }));
  /** Juga sempre l'opció B fins al final i retorna les situacions que han sortit. */
  const juga = (llavor: number) =>
    simula(aleatori, llavor, () => ({ tipus: "opcio", opcio: "B", ajustos: {} })).torns.map((t) => t.situacio);

  it("amb la mateixa llavor surt sempre la mateixa seqüència", () => {
    expect(juga(42)).toEqual(juga(42));
  });

  it("no repeteix situacions i només en treu de la llista del mandat", () => {
    for (const llavor of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const situacions = juga(llavor);
      expect(new Set(situacions).size).toBe(3);
      expect(situacions.every((s) => [10, 20, 30].includes(s))).toBe(true);
    }
  });

  it("llavors diferents donen ordres diferents", () => {
    const ordres = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((l) => juga(l).join(",")));

    expect(ordres.size).toBeGreaterThan(1);
  });
});

describe("contrafactuals", () => {
  const partida: Partida = { llavor: 7, historial: [jugada(10, "A"), jugada(20, "A"), jugada(40, "B")] };

  it("són deterministes", () => {
    expect(contrafactuals(base(), partida)).toEqual(contrafactuals(base(), partida));
  });

  it("donen una branca per cada opció no triada de cada torn, i el resultat real", () => {
    const result = contrafactuals(base(), partida);

    expect(result.branques.map((b) => [b.torn, b.situacio, b.opcio])).toEqual([
      [1, 10, "B"],
      [2, 20, "B"],
      [3, 40, "A"],
    ]);
    expect(result.real.convivencia).toBe(reprodueix(base(), partida).convivencia);
  });

  it("si la branca no activa el diferit, juga la situació que tocava i n'aproxima la decisió", () => {
    const branca = contrafactuals(base(), partida).branques[0]!;

    // Sense 10A no hi ha diferit: el torn 3 és la 30, que no es va jugar → mitjana de les opcions.
    expect(branca.aproximacions).toHaveLength(1);
    expect(branca.aproximacions[0]).toMatch(/30/);
  });

  it("canviar l'última decisió no necessita cap aproximació", () => {
    expect(contrafactuals(base(), partida).branques[2]?.aproximacions).toEqual([]);
  });

  it("falla si la partida no s'ha acabat", () => {
    expect(() => contrafactuals(base(), { llavor: 7, historial: [jugada(10, "A")] })).toThrow(/acabat/);
  });
});

describe("proposta del jugador (opció «P»)", () => {
  const proposta = opcio({ economia: 1, descans: -1 }, { etiquetes: ["soroll"], diferits: [{ despres: 2, situacio: 40, per: "Ve de la proposta." }] });
  const partida: Partida = {
    llavor: 7,
    historial: [{ situacio: 10, opcio: "P", ajustos: {}, proposta }, jugada(20, "A"), jugada(40, "B")],
  };

  it("es juga com una opció més: impactes, etiquetes per a les regles i diferits", () => {
    const sim = reprodueix(base(), partida);

    expect(sim.torns[0]?.impactes).toMatchObject({ economia: 1, descans: -1 });
    expect(sim.torns[1]?.regles.map((r) => r.per)).toEqual(["Hi ha soroll."]);
    expect(sim.torns[2]?.diferit?.per).toBe("Ve de la proposta.");
  });

  it("als contrafactuals, es compara amb les opcions de l'arbre", () => {
    const result = contrafactuals(base(), partida);

    expect(result.branques.filter((b) => b.torn === 1).map((b) => b.opcio)).toEqual(["A", "B"]);
  });
});

describe("arbre real (content/arbre.json)", () => {
  // Ordre: veïna, jove, comerciant, gran, mobilitat reduïda. Inclou la referència (mitjana de les
  // opcions de la situació) i l'impacte directe relatiu de la biblioteca.
  it.each([
    // Mantenir l'horari: la veïna hi guanya una mica; el jove i la comerciant, que esperaven més, hi perden.
    { situacio: 2, opcio: "A", canvis: [3, -7, -8, -1, -2] },
    // Concert fins tard: guanyen el jove i la comerciant; perden la veïna i la gran (tots al límit de ±25).
    { situacio: 3, opcio: "B", canvis: [-25, 25, 25, -25, -1] },
    { situacio: 4, opcio: "B", canvis: [-25, -1, 19, -17, 19] },
    { situacio: 18, opcio: "A", canvis: [4, -7, -22, 20, 25] },
    { situacio: 30, opcio: "A", canvis: [4, -23, -1, 3, -12] },
    // Esport només al matí: hi guanya la gent gran.
    { situacio: 40, opcio: "A", canvis: [-10, -1, -10, 19, -12] },
  ])("aplica la satisfacció calibrada a l'inici del mandat ($situacio$opcio)", async ({ situacio, opcio, canvis }) => {
    const { content, arbre } = await loadGame(path.resolve(import.meta.dirname, "../../content"));
    const fix = { ...arbre, mandat: { torns: 1, aleatori: false, situacions: [situacio] } };
    const b: Base = { arbre: fix, perfils: content.perfils, indicadors: content.indicadors };

    const sim = reprodueix(b, { llavor: 1, historial: [jugada(situacio, opcio)] });

    expect(sim.torns[0]?.resultat.satisfaccio.map((p) => p.canvi)).toEqual(canvis);
  });

  it("ampliar l'horari de terrassa només compensa l'accés si s'ha alliberat la vorera", async () => {
    const { arbre } = await loadGame(path.resolve(import.meta.dirname, "../../content"));
    const opcio = arbre.situacions.find((s) => s.situacio === 2)!.opcions.B!;
    const ctx = context({ indicadors: { ...context().indicadors, accessibilitat: 65, descans: 35 } });
    const senseVoreraLliure = impactesOpcio(opcio, ctx);
    const ambVoreraLliure = impactesOpcio(opcio, { ...ctx, etiquetes: new Set(["vorera-lliure"]) });

    expect(senseVoreraLliure).toMatchObject({ impactes: { accessibilitat: -1, descans: -2 }, regles: [] });
    expect(ambVoreraLliure.impactes).toMatchObject({ accessibilitat: 0, descans: -2 });
    expect(ambVoreraLliure.regles).toHaveLength(1);
  });

  it("activa la festa amb convivència alta i les opcions canvien convivència, economia i espai", async () => {
    const { content, arbre, triggers } = await loadGame(path.resolve(import.meta.dirname, "../../content"));
    const fix = {
      ...arbre,
      mandat: { ...arbre.mandat, torns: 2, aleatori: false, situacions: [2, 16] },
    };
    const opcio = fix.situacions.find((s) => s.situacio === 2)!.opcions.A!;
    opcio.impactesBase = {
      descans: 1,
      accessibilitat: 0,
      economia: 1,
      vidaSocial: 0,
      espaiCuidat: 1,
      seguretat: 0,
    };
    const b: Base = {
      arbre: fix,
      perfils: content.perfils,
      indicadors: content.indicadors,
      triggers: triggers.map(({ si, per, situacio }) => ({ si, per, situacio: situacio.id })),
    };

    const convivenciaModerada = reprodueix(b, { llavor: 1, historial: [jugada(2, "A")] });
    expect(convivenciaModerada.convivencia).toBeGreaterThan(60);
    expect(convivenciaModerada.convivencia).toBeLessThanOrEqual(75);
    expect(convivenciaModerada.seguent).not.toMatchObject({ situacio: 52 });

    // Amb el límit de canvi per decisió, cap perfil no passa de 75 en un torn: calen dos torns bons.
    const totPositiu = { descans: 1, accessibilitat: 1, economia: 1, vidaSocial: 1, espaiCuidat: 1, seguretat: 1 };
    opcio.impactesBase = { ...totPositiu };
    fix.situacions.find((s) => s.situacio === 16)!.opcions.A!.impactesBase = { ...totPositiu };
    const primerTorn = reprodueix(b, { llavor: 1, historial: [jugada(2, "A")] });
    expect(primerTorn.convivencia).toBeLessThanOrEqual(75);

    const inici = reprodueix(b, { llavor: 1, historial: [jugada(2, "A"), jugada(16, "A")] });

    expect(inici.convivencia).toBeGreaterThan(75);
    expect(inici.seguent).toMatchObject({ situacio: 52 });

    const resultats = ["A", "B", "C"].map((opcio) =>
      reprodueix(b, { llavor: 1, historial: [jugada(2, "A"), jugada(16, "A"), jugada(52, opcio)] }).torns[2]!,
    );
    expect(new Set(resultats.map((torn) => torn.resultat.convivencia.despres.valor)).size).toBeGreaterThan(1);
    expect(new Set(resultats.map((torn) => torn.resultat.indicadors.despres.economia)).size).toBeGreaterThan(1);
    expect(new Set(resultats.map((torn) => torn.resultat.indicadors.despres.espaiCuidat)).size).toBeGreaterThan(1);
  });

  it("activa la situació dels impostos quan l'economia baixa de 40", async () => {
    const { content, arbre, triggers } = await loadGame(path.resolve(import.meta.dirname, "../../content"));
    const fix = { ...arbre, mandat: { ...arbre.mandat, aleatori: false, situacions: [16, 2, 6, 21] } };
    const indicadors = content.indicadors.map((indicador) =>
      indicador.id === "economia" ? { ...indicador, valorInicial: 45 } : indicador,
    );
    const b: Base = {
      arbre: fix,
      perfils: content.perfils,
      indicadors,
      triggers: triggers.map(({ si, per, situacio }) => ({ si, per, situacio: situacio.id })),
    };

    const sim = reprodueix(b, { llavor: 1, historial: [jugada(16, "A")] });

    expect(sim.estat.indicadors.economia).toBe(35);
    expect(sim.seguent).toMatchObject({
      torn: 2,
      situacio: 51,
      diferit: { per: "La despesa de la nova actuació ha fet baixar l'economia del barri. Ara cal decidir com es finança." },
    });
  });

  it("«Terrasses fins tard» B posa a la cua «Música nocturna» dos torns després", async () => {
    const { content, arbre } = await loadGame(path.resolve(import.meta.dirname, "../../content"));
    const fix = { ...arbre, mandat: { ...arbre.mandat, aleatori: false, situacions: [2, 16, 6, 21] } };
    const b: Base = { arbre: fix, perfils: content.perfils, indicadors: content.indicadors };

    const sim = reprodueix(b, { llavor: 1, historial: [jugada(2, "B"), jugada(16, "B")] });

    expect(sim.torns[0]?.impactes).toEqual({
      descans: -2,
      accessibilitat: -1,
      economia: 2,
      vidaSocial: 2,
      espaiCuidat: -1,
      seguretat: 1,
    });
    expect(sim.torns[1]?.regles.map((r) => r.per)).toEqual([
      "Amb la terrassa a la calçada i l'horari ampliat, el soroll arriba més a prop de les finestres.",
    ]);
    // El descans ha baixat a 35 (< 45): arriba el diferit.
    expect(sim.seguent).toMatchObject({ torn: 3, situacio: 1, diferit: { origen: { torn: 1, situacio: 2, opcio: "B" } } });
  });

  it("si el descans s'ha recuperat quan toca, «Música nocturna» no arriba", async () => {
    const { content, arbre } = await loadGame(path.resolve(import.meta.dirname, "../../content"));
    const fix = { ...arbre, mandat: { ...arbre.mandat, aleatori: false, situacions: [2, 16, 6, 21] } };
    const b: Base = { arbre: fix, perfils: content.perfils, indicadors: content.indicadors };

    // 16A treu taules i la regla torna el descans a 45: la condició (< 45) ja no es compleix.
    const sim = reprodueix(b, { llavor: 1, historial: [jugada(2, "B"), jugada(16, "A")] });

    expect(sim.estat.indicadors.descans).toBe(45);
    expect(sim.seguent).toEqual({ torn: 3, situacio: 6 });
  });
});
