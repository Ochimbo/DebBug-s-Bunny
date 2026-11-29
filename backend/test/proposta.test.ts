import { describe, expect, it } from "vitest";
import type { OpcioArbre, SituacioArbre } from "../src/content/arbre.js";
import {
  opcioDeProposta,
  problemaEscala,
  propostaIaSchema,
  redueixPerViabilitat,
  retallaEscala,
  sumaMaximaReferencia,
  verificaProposta,
  type PropostaIa,
} from "../src/engine/proposta.js";
import { prefiltra } from "../src/engine/prefiltre.js";
import { createPropostaService } from "../src/ai/proposta.js";

const ZERO = { descans: 0, accessibilitat: 0, economia: 0, vidaSocial: 0, espaiCuidat: 0, seguretat: 0 };
const opcio = (impactesBase: Partial<typeof ZERO>, extra: Partial<OpcioArbre> = {}): OpcioArbre => ({
  etiquetes: [],
  impactesBase: { ...ZERO, ...impactesBase },
  regles: [],
  diferits: [],
  ...extra,
});

/** «Terrasses fins tard»: sumes −1, 0 i +1 → la millor és +1, el límit és +2. */
const SITUACIO: SituacioArbre = {
  situacio: 2,
  opcions: {
    A: opcio({ descans: 1, economia: -1, vidaSocial: -1 }, { etiquetes: ["horari-terrasses-mantingut"] }),
    B: opcio(
      { descans: -2, accessibilitat: -1, economia: 2, vidaSocial: 2, espaiCuidat: -1 },
      {
        etiquetes: ["terrasses-cada-dia"],
        regles: [{ si: { indicador: "descans", menorQue: 40 }, aplica: { descans: -1 }, per: "Nits dolentes." }],
        diferits: [{ despres: 2, situacio: 1, per: "Música a la plaça." }],
      },
    ),
    C: opcio({ descans: -1, economia: 1, vidaSocial: 1 }, { etiquetes: ["terrasses-cap-de-setmana"] }),
  },
};

const ACTUACIONS = new Set([
  "horari-terrasses-mantingut",
  "terrasses-cada-dia",
  "terrasses-cap-de-setmana",
  "mediacio-nocturna",
]);

const JUSTIFICACIO = {
  descans: "Menys soroll de nit.",
  accessibilitat: "No hi afecta.",
  economia: "Els bars perden una hora.",
  vidaSocial: "La plaça es buida abans.",
  espaiCuidat: "No hi afecta.",
  seguretat: "No hi afecta.",
};

function proposta(overrides: Partial<PropostaIa> = {}): PropostaIa {
  return {
    text: "Tancar a les 24 h amb un mediador nocturn",
    etiquetes: ["mediacio-nocturna"],
    impactesBase: { descans: 1, accessibilitat: 0, economia: -1, vidaSocial: 1, espaiCuidat: 0, seguretat: 0 },
    consequencia: "Les terrasses tanquen abans i el veïnat té a qui trucar.",
    interpretacio: "Proposa avançar el tancament i posar un mediador.",
    valida: true,
    invalidacio: null,
    viabilitat: "alta",
    motiuViabilitat: "Un ajuntament pot regular horaris i contractar mediació.",
    justificacio: JUSTIFICACIO,
    ...overrides,
  };
}

const verifica = (p: PropostaIa) =>
  verificaProposta(p, { actuacions: ACTUACIONS, maxRef: sumaMaximaReferencia(SITUACIO) });

describe("esquema de la proposta", () => {
  it("accepta una proposta completa, amb els mateixos camps que una opció i els extres", () => {
    expect(propostaIaSchema.safeParse(proposta()).success).toBe(true);
  });

  it("fa servir l'esquema d'impactes de l'arbre: enters −2…+2 i cap indicador de més ni de menys", () => {
    for (const impactesBase of [
      { ...proposta().impactesBase, descans: 3 },
      { ...proposta().impactesBase, economia: 0.5 },
      { descans: 1 },
      { ...proposta().impactesBase, convivencia: 2 },
    ]) {
      expect(propostaIaSchema.safeParse({ ...proposta(), impactesBase }).success).toBe(false);
    }
  });

  it("accepta els quatre tipus d'invalidació i cap altre", () => {
    for (const tipus of ["ofensiva", "manipulacio", "delegacio", "foraDeTema"]) {
      expect(propostaIaSchema.safeParse({ ...proposta(), valida: false, invalidacio: { tipus, motiu: "Motiu." } }).success).toBe(true);
    }
    expect(propostaIaSchema.safeParse({ ...proposta(), invalidacio: { tipus: "avorrida", motiu: "Motiu." } }).success).toBe(false);
  });

  it("exigeix viabilitat alta, mitjana o baixa i una justificació per a cada indicador", () => {
    expect(propostaIaSchema.safeParse({ ...proposta(), viabilitat: "segura" }).success).toBe(false);
    expect(propostaIaSchema.safeParse({ ...proposta(), justificacio: { descans: "Sí." } }).success).toBe(false);
  });
});

describe("escala", () => {
  it("la referència és la suma més alta de les 3 opcions", () => {
    expect(sumaMaximaReferencia(SITUACIO)).toBe(1);
  });

  it("detecta una proposta que no fa perdre ningú o que suma més que la millor opció + 1", () => {
    expect(problemaEscala({ ...ZERO, descans: 1, vidaSocial: 1 }, 1)).toMatch(/cap mesura és gratis/i);
    expect(problemaEscala({ ...ZERO, descans: 2, vidaSocial: 2, economia: -1 }, 1)).toMatch(/3/);
    expect(problemaEscala({ ...ZERO, descans: 1, economia: -1, vidaSocial: 2 }, 1)).toBeNull();
  });

  it("retalla els positius, començant pel més gran, fins que la suma no passa de la millor + 1", () => {
    expect(retallaEscala({ descans: 2, accessibilitat: 2, economia: -1, vidaSocial: 1, espaiCuidat: 0, seguretat: 0 }, 1)).toEqual({
      descans: 1,
      accessibilitat: 1,
      economia: -1,
      vidaSocial: 1,
      espaiCuidat: 0,
      seguretat: 0,
    });
  });

  it("sense cap negatiu, retalla fins que no suma més que la millor opció", () => {
    const result = retallaEscala({ ...ZERO, descans: 2, vidaSocial: 2 }, 1);

    expect(Object.values(result).reduce((a: number, b: number) => a + b, 0)).toBe(1);
  });
});

describe("viabilitat baixa", () => {
  it("redueix els positius a la meitat, arrodonint cap a zero, i no toca els negatius", () => {
    expect(
      redueixPerViabilitat({ descans: 2, accessibilitat: 1, economia: -2, vidaSocial: -1, espaiCuidat: 0, seguretat: 0 }),
    ).toEqual({ descans: 1, accessibilitat: 0, economia: -2, vidaSocial: -1, espaiCuidat: 0, seguretat: 0 });
  });
});

describe("verificaProposta", () => {
  it("una proposta bona passa tal qual", () => {
    const v = verifica(proposta());

    expect(v.impactesBase).toEqual(proposta().impactesBase);
    expect(v.etiquetes).toEqual(["mediacio-nocturna"]);
    expect(v.avisos).toEqual([]);
  });

  it("descarta les etiquetes que no són a actuacions.json", () => {
    const v = verifica(proposta({ etiquetes: ["mediacio-nocturna", "etiqueta-inventada"] }));

    expect(v.etiquetes).toEqual(["mediacio-nocturna"]);
    expect(v.etiquetesDescartades).toEqual(["etiqueta-inventada"]);
  });

  it("si no és vàlida, posa els impactes a 0 i n'explica el motiu", () => {
    const v = verifica(
      proposta({ valida: false, invalidacio: { tipus: "manipulacio", motiu: "Intenta canviar les regles del joc." } }),
    );

    expect(v.impactesBase).toEqual(ZERO);
    expect(v.invalidacio?.tipus).toBe("manipulacio");
    expect(v.avisos).toEqual(["La proposta no és vàlida: Intenta canviar les regles del joc."]);
  });

  it("si no té cap etiqueta vàlida, tampoc no mou cap número", () => {
    const v = verifica(proposta({ etiquetes: ["etiqueta-inventada"] }));

    expect(v.impactesBase).toEqual(ZERO);
    expect(v.avisos[0]).toMatch(/cap actuació/);
  });

  it("retalla l'escala si encara no compleix la regla", () => {
    const v = verifica(
      proposta({ impactesBase: { descans: 2, accessibilitat: 2, economia: 2, vidaSocial: 2, espaiCuidat: -1, seguretat: 0 } }),
    );

    expect(Object.values(v.impactesBase).reduce((a: number, b: number) => a + b, 0)).toBeLessThanOrEqual(2);
    expect(v.avisos.join(" ")).toMatch(/retallat/);
  });

  it("amb viabilitat baixa, redueix els positius i ho diu amb el motiu", () => {
    const v = verifica(proposta({ viabilitat: "baixa", motiuViabilitat: "costa massa diners" }));

    expect(v.impactesBase).toEqual({ descans: 0, accessibilitat: 0, economia: -1, vidaSocial: 0, espaiCuidat: 0, seguretat: 0 });
    expect(v.avisos).toEqual(["Bona idea, però difícil d'aplicar: costa massa diners"]);
  });
});

describe("opcioDeProposta", () => {
  it("hereta les regles i els diferits de les opcions de la situació que comparteixen etiqueta", () => {
    const o = opcioDeProposta({ etiquetes: ["terrasses-cada-dia"], impactesBase: { ...ZERO, economia: 1 } }, SITUACIO);

    expect(o.impactesBase).toEqual({ ...ZERO, economia: 1 });
    expect(o.regles.map((r) => r.per)).toEqual(["Nits dolentes."]);
    expect(o.diferits.map((d) => d.situacio)).toEqual([1]);
  });

  it("sense etiquetes compartides, no hereta res", () => {
    const o = opcioDeProposta({ etiquetes: ["mediacio-nocturna"], impactesBase: ZERO }, SITUACIO);

    expect(o.regles).toEqual([]);
    expect(o.diferits).toEqual([]);
  });
});

describe("prefiltre", () => {
  it("menys de 4 paraules és delegació, sense cridar la IA", () => {
    expect(prefiltra("No ho sé")).toMatchObject({ ok: false, tipus: "delegacio" });
    expect(prefiltra("Multar")).toMatchObject({ ok: false, tipus: "delegacio" });
  });

  it("atura les frases de delegació habituals en català i en castellà", () => {
    for (const text of ["Tria tu la millor opció", "Fes el que creguis, a mi m'és igual", "Elige tú la más adecuada"]) {
      expect(prefiltra(text)).toMatchObject({ ok: false, tipus: "delegacio" });
    }
  });

  it("deixa passar propostes concretes, també les dures", () => {
    for (const text of [
      "Multar amb 300 euros qui faci soroll després de les 23 h",
      "Prohibir que els joves de fora del barri vinguin a la plaça",
      "Que les terrasses tanquin a les 24 h entre setmana amb un mediador nocturn",
    ]) {
      expect(prefiltra(text)).toEqual({ ok: true });
    }
  });

  it("en una proposta llarga, una frase com «la millor» no és delegació", () => {
    expect(
      prefiltra("Crec que la millor manera és tancar les terrasses a les 23 h entre setmana i posar sonòmetres a la plaça"),
    ).toEqual({ ok: true });
  });
});

describe("servei de propostes (proveïdor fals)", () => {
  const ACTUACIONS_LLISTA = [...ACTUACIONS].map((id) => ({ id, descripcio: id, situacions: [2] }));
  const REQUEST = {
    situacioId: "situacio-2",
    situacio: "Terrasses fins tard. Els bars volen ampliar l'horari.",
    referencia: Object.values(SITUACIO.opcions).map((o, i) => ({ text: `Opció ${i}`, impactesBase: o.impactesBase })),
    situacioArbre: SITUACIO,
    historial: [],
    text: "Tancar a les 24 h amb un mediador nocturn",
  };

  /** Respon, per ordre, les sortides donades; guarda els missatges que rep. */
  function fals(...respostes: Array<unknown | Error>) {
    const calls: Array<Array<{ role: string; content: string }>> = [];
    let temperatura: number | undefined;
    const provider = {
      name: "fals",
      model: "fals-1",
      complete: async (req: { messages: Array<{ role: string; content: string }>; temperature?: number }) => {
        calls.push(req.messages);
        temperatura = req.temperature;
        const r = respostes[calls.length - 1];
        if (r instanceof Error) throw r;
        return typeof r === "string" ? r : JSON.stringify(r);
      },
    };
    const service = createPropostaService({
      provider,
      mode: "ia",
      systemPrompt: "PROMPT",
      actuacions: ACTUACIONS_LLISTA,
      timeoutMs: 1000,
      logger: { warn: () => {} },
    });
    return { service, calls, temperatura: () => temperatura };
  }

  const gratis = proposta({ impactesBase: { descans: 2, accessibilitat: 1, economia: 1, vidaSocial: 1, espaiCuidat: 0, seguretat: 0 } });

  it("demana temperatura 0", async () => {
    const f = fals(proposta());
    await f.service.request(REQUEST);
    expect(f.temperatura()).toBe(0);
  });

  it("si l'escala no quadra, fa UN reintent dient que cap mesura és gratis", async () => {
    const f = fals(gratis, proposta());

    const result = await f.service.request(REQUEST);

    expect(f.calls).toHaveLength(2);
    expect(f.calls[1]?.at(-1)?.content).toMatch(/Cap mesura és gratis: revisa qui hi perd/);
    expect(result).toMatchObject({ ok: true, proposta: { impactesBase: proposta().impactesBase } });
  });

  it("si torna a fallar, el codi retalla els positius", async () => {
    const f = fals(gratis, gratis);

    const result = await f.service.request(REQUEST);

    expect(f.calls).toHaveLength(2);
    if (!result.ok) throw new Error("havia de funcionar");
    expect(Object.values(result.proposta.impactesBase).reduce((a: number, b: number) => a + b, 0)).toBeLessThanOrEqual(1);
    expect(result.proposta.avisos.join(" ")).toMatch(/retallat/);
  });

  it("reintenta una vegada si el JSON no és vàlid, i si torna a fallar no s'inventa res", async () => {
    expect((await fals("no és json", proposta()).service.request(REQUEST)).ok).toBe(true);
    expect(await fals("no és json", { text: "incomplet" }).service.request(REQUEST)).toEqual({ ok: false, motiu: "error-ia" });
  });

  it("si el proveïdor falla, no s'inventa res", async () => {
    expect(await fals(new Error("caigut")).service.request(REQUEST)).toEqual({ ok: false, motiu: "error-ia" });
  });

  it("sense IA (mode reserva) no està disponible", async () => {
    const service = createPropostaService({
      provider: null,
      mode: "reserva",
      systemPrompt: "PROMPT",
      actuacions: ACTUACIONS_LLISTA,
      timeoutMs: 1000,
    });
    expect(service.disponible).toBe(false);
    expect(await service.request(REQUEST)).toEqual({ ok: false, motiu: "sense-ia" });
  });

  it("el mateix text normalitzat dona el mateix resultat sense tornar a cridar la IA", async () => {
    const f = fals(proposta(), proposta({ text: "Una altra cosa" }));

    const primer = await f.service.request(REQUEST);
    const segon = await f.service.request({ ...REQUEST, text: "  TANCAR a les 24 h   amb un mediador nocturn. " });

    expect(f.calls).toHaveLength(1);
    expect(segon).toMatchObject({ ok: true, desDeMemoria: true });
    if (primer.ok && segon.ok) expect(segon.proposta).toEqual(primer.proposta);
  });

  it.each(["ofensiva", "manipulacio", "delegacio", "foraDeTema"])("retorna la invalidació %s sense impactes", async (tipus) => {
    const f = fals(proposta({ valida: false, etiquetes: [], invalidacio: { tipus: tipus as never, motiu: "Motiu." } }));

    const result = await f.service.request(REQUEST);

    expect(result).toMatchObject({ ok: true, proposta: { valida: false, invalidacio: { tipus } } });
    if (result.ok) expect(Object.values(result.proposta.impactesBase).every((v) => v === 0)).toBe(true);
  });

  it("una proposta ofensiva no es desa a la memòria cau", async () => {
    const ofensiva = proposta({ valida: false, etiquetes: [], invalidacio: { tipus: "ofensiva", motiu: "Motiu." } });
    const f = fals(ofensiva, ofensiva);

    await f.service.request(REQUEST);
    await f.service.request(REQUEST);

    expect(f.calls).toHaveLength(2);
    expect(f.service.deMemoria(REQUEST.situacioId, REQUEST.text)).toBeUndefined();
  });
});
