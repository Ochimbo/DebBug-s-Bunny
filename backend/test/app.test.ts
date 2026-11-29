import path from "node:path";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createIntroService } from "../src/ai/introduccio.js";
import { createMediadorService } from "../src/ai/mediador.js";
import type { LlmProvider } from "../src/ai/providers.js";
import { createPropostaService } from "../src/ai/proposta.js";
import { createReactionsService } from "../src/ai/reactions.js";
import { MOTIU_RESERVA } from "../src/ai/reserva.js";
import { createVeiService } from "../src/ai/veiPersonalitzat.js";
import { createApp } from "../src/app.js";
import type { Actuacio, Arbre } from "../src/content/arbre.js";
import type { TriggerRule } from "../src/content/triggers.js";
import { loadGame } from "../src/content/loadContent.js";
import type { GameContent } from "../src/content/schemas.js";
import { VEI_PERSONALITZAT_ID, type SeleccioVei, type VeiPersonalitzat } from "../src/content/veiPersonalitzat.js";
import { createPartidaService, type PartidaApi } from "../src/partida.js";
import { exampleOutput } from "./fixtures.js";

const CONTENT_DIR = path.resolve(import.meta.dirname, "../../content");
const ALLOWED_ORIGIN = "http://localhost:8081";
const AI_STATUS = { mode: "reserva" as const, provider: null, model: null };
const LLAVOR = 123;
const silent = { warn: () => {} };

describe("API", () => {
  let content: GameContent;
  let arbre: Arbre;
  let actuacions: Actuacio[];
  let triggers: TriggerRule[];

  beforeAll(async () => {
    const loaded = await loadGame(CONTENT_DIR);
    ({ content, arbre, actuacions } = loaded);
    triggers = loaded.triggers.map(({ si, per, situacio }) => ({ si, per, situacio: situacio.id }));
  });

  /** App amb el joc de veritat. Sense proveïdor, la IA respon amb la reserva. */
  const app = (
    options: {
      provider?: LlmProvider | null;
      ordreFix?: number[];
      propostaProvider?: LlmProvider | null;
      veiProvider?: LlmProvider | null;
      limitDecisions?: { finestraMs: number; max: number };
      triggers?: TriggerRule[];
    } = {},
  ) => {
    const provider = options.provider ?? null;
    const arbreDelJoc = options.ordreFix
      ? { ...arbre, mandat: { ...arbre.mandat, aleatori: false, situacions: options.ordreFix } }
      : arbre;
    const reactions = createReactionsService({
      provider,
      mode: "ia",
      profiles: content.perfils,
      systemPrompt: "PROMPT",
      timeoutMs: 1000,
      logger: silent,
    });
    const intro = createIntroService({ provider, mode: "ia", systemPrompt: "INTRO", timeoutMs: 1000, logger: silent });
    const mediador = createMediadorService({
      provider,
      mode: "ia",
      profiles: content.perfils,
      systemPrompt: "MEDIADOR",
      timeoutMs: 1000,
      logger: silent,
    });
    const propostes = createPropostaService({
      provider: options.propostaProvider ?? null,
      mode: "ia",
      systemPrompt: "PROPOSTA",
      actuacions,
      timeoutMs: 1000,
      logger: silent,
    });
    return createApp({
      content,
      corsOrigins: [ALLOWED_ORIGIN],
      ai: AI_STATUS,
      torns: arbreDelJoc.mandat.torns + (options.triggers?.length ?? 0),
      vei: createVeiService({ provider: options.veiProvider ?? null, systemPrompt: "VEI", timeoutMs: 1000 }),
      ...(options.limitDecisions ? { limitDecisions: options.limitDecisions } : {}),
      partida: createPartidaService({
        content,
        base: {
          arbre: arbreDelJoc,
          perfils: content.perfils,
          indicadors: content.indicadors,
          triggers: options.triggers,
        },
        reactions,
        intro,
        mediador,
        propostes,
        novaLlavor: () => LLAVOR,
      }),
    });
  };

  /** Juga la situació que toca amb l'opció donada i retorna la resposta. */
  async function decideix(a: ReturnType<typeof app>, partida: PartidaApi, opcioId: string) {
    const estat = await request(a).post("/api/partida").send({ partida });
    return request(a)
      .post("/api/decision")
      .send({ partida, situacioId: estat.body.seguent.situacioId, opcioId });
  }

  /** Juga tot el mandat triant sempre la mateixa opció. */
  async function jugaTot(a: ReturnType<typeof app>, opcioId = "a") {
    let partida: PartidaApi = (await request(a).post("/api/partida").send({})).body.partida;
    for (let i = 0; i < arbre.mandat.torns; i++) {
      partida = (await decideix(a, partida, opcioId)).body.partida;
    }
    return partida;
  }

  it("GET /api/health respon ok i l'estat de la IA", async () => {
    const res = await request(app()).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, aiMode: "reserva", aiProvider: null, aiModel: null });
  });

  it("GET /api/game serveix perfils, indicadors i les situacions de l'arbre, sense els impactes", async () => {
    const res = await request(app()).get("/api/game");

    expect(res.status).toBe(200);
    expect(res.body.perfils).toHaveLength(5);
    expect(res.body.indicadors).toHaveLength(7);
    expect(res.body.situacions).toEqual(content.situacions);
    expect(JSON.stringify(res.body)).not.toMatch(/impactesBase|regles|diferits/);
  });

  it("POST /api/partida comença una partida amb llavor i diu la primera situació", async () => {
    const res = await request(app()).post("/api/partida").send({});

    expect(res.status).toBe(200);
    expect(res.body.partida).toEqual({ llavor: LLAVOR, historial: [] });
    expect(res.body.seguent).toMatchObject({ torn: 1, torns: 4 });
    expect(content.situacions.map((s) => s.id)).toContain(res.body.seguent.situacioId);
  });

  describe("veí personalitzat", () => {
    const seleccio: SeleccioVei = {
      nom: "Marc",
      edat: "de31a45",
      ocupacio: "nocturna",
      familia: "fillsPetits",
      entorn: "placaActiva",
      mobilitat: ["bicicleta", "peu"],
      aficions: ["passejar", "familia"],
      personalitat: ["empatic", "pragmatic", "dialogant"],
      prioritats: ["descans", "seguretat", "mobilitat"],
      necessitats: ["descansDiurn"],
      avatar: "riu",
    };
    const fitxaAi = {
      edat: 38,
      descripcio: "En Marc treballa de nit i viu amb els seus fills al costat d'una plaça activa.",
      necessitats: ["Descansar durant el dia"],
      molesties: ["El soroll a les hores de descans"],
      horaris: "Treballa de nit i fa trajectes curts de tarda.",
      toDeVeu: "Dialoga amb calma i busca acords concrets.",
      pesos: { descans: 3, accessibilitat: 1, economia: 1, vidaSocial: 1, espaiCuidat: 3 },
      reaccioReserva: "Vull veure com ens afecta abans de fer balanç.",
      detalls: {
        personalitat: "Empàtic, pragmàtic i dialogant.",
        interessos: ["Passejar amb la família"],
        prioritats: seleccio.prioritats.map((id) => ({ id, motiu: `Defensa ${id} en el dia a dia.` })),
        espaiPublic: "Travessa la plaça a peu i en bicicleta.",
        conflictes: ["Busca acords entre els horaris de descans i l'activitat del barri."],
      },
    };
    const fake = (complete: LlmProvider["complete"]): LlmProvider => ({ name: "fals", model: "fals", complete });
    const genera = (a: ReturnType<typeof app>, tria: object = seleccio) =>
      request(a).post("/api/vei-personalitzat").send(tria);
    const inicia = (a: ReturnType<typeof app>, vei: VeiPersonalitzat) =>
      request(a).post("/api/partida").send({ vei });

    it("refà una resposta incoherent i retorna una fitxa del joc amb la selecció original", async () => {
      const crides: string[] = [];
      const a = app({ veiProvider: fake(async ({ messages }) => {
        crides.push(messages[0]!.content);
        return JSON.stringify(crides.length === 1 ? { ...fitxaAi, edat: 20 } : fitxaAi);
      }) });

      const cataleg = await request(a).get("/api/game");
      expect(cataleg.body.creacioVei).toMatchObject({ disponible: true, opcions: { avatar: expect.any(Array) } });
      const res = await genera(a, { ...seleccio, nom: " Marc " });

      expect(res.status).toBe(200);
      expect(crides).toHaveLength(2);
      expect(crides[0]).toContain('<seleccio_vei>\n{\n  "nom": "Marc"');
      expect(crides[0]).toContain("Necessita descansar durant el dia");
      expect(res.body).toMatchObject({
        id: VEI_PERSONALITZAT_ID, nom: "Marc", edat: 38,
        // La seguretat és la 2a prioritat: pes 2, encara que la IA no l'hagi posat. L'espai cuidat ja no
        // n'és cap, i queda a 1 encara que la IA hi posi 3.
        pesos: { descans: 3, accessibilitat: 1, economia: 1, vidaSocial: 1, espaiCuidat: 1, seguretat: 2 },
        personalitzat: { seleccio, detalls: fitxaAi.detalls },
      });
    });

    it("rebutja seleccions incorrectes abans de cridar el proveïdor", async () => {
      let crides = 0;
      const a = app({ veiProvider: fake(async () => {
        crides += 1;
        return JSON.stringify(fitxaAi);
      }) });

      for (const canvi of [
        { nom: "</seleccio_vei>" },
        { avatar: "inexistent" },
        { aficions: ["esport", "passejar", "bars", "tranquil", "cultura"] },
        { personalitat: ["empatic", "flexible", "actiu", "pacient"] },
        { prioritats: ["descans", "descans", "mobilitat"] },
        { necessitats: ["cap", "descansDiurn"] },
      ]) {
        expect((await genera(a, { ...seleccio, ...canvi })).status).toBe(400);
      }
      expect(crides).toBe(0);
    });

    it("retorna un error recuperable si la IA està aturada, falla o no respecta la selecció", async () => {
      expect((await genera(app())).status).toBe(503);
      expect((await genera(app({ veiProvider: fake(async () => { throw new Error("Sense connexió"); }) }))).status).toBe(503);
      const invertides = { ...fitxaAi.detalls, prioritats: [...fitxaAi.detalls.prioritats].reverse() };
      const a = app({ veiProvider: fake(async () => JSON.stringify({ ...fitxaAi, detalls: invertides })) });
      expect((await genera(a)).status).toBe(503);
    });

    it("juga tot el mandat amb els sis perfils, els ajustos, el diferit i els contrafactuals", async () => {
      const missatges: string[] = [];
      const a = app({
        ordreFix: [2, 16, 6, 21],
        veiProvider: fake(async () => JSON.stringify(fitxaAi)),
        provider: fake(async ({ system, messages }) => {
          const msg = messages[0]!.content;
          missatges.push(msg);
          if (system === "INTRO") return JSON.stringify({ text: "El soroll continua després dels canvis d'horari." });
          if (system === "MEDIADOR") return JSON.stringify({
            sintesi: "En Marc havia de compaginar descans i activitat a la plaça.",
            decisions: [], perspectives: "Les necessitats del veïnat variaven.", contrafactuals: "Hi havia altres equilibris possibles.",
          });
          const original = exampleOutput();
          return JSON.stringify({
            ...original,
            reaccions: [...original.reaccions, {
              perfil: VEI_PERSONALITZAT_ID,
              opinio: "Em costa descansar, però entenc que la terrassa dona feina al barri.",
              ajust: 1,
              motiu: "Valora el benefici col·lectiu de la mesura.",
            }],
          });
        }),
      });
      const { body: vei } = await genera(a);
      const inici = await inicia(a, vei);
      expect(inici.status).toBe(200);
      let partida: PartidaApi = inici.body.partida;
      let satisfaccio = 50;
      for (const opcio of ["b", "b", "a", "a"]) {
        const res = await decideix(a, partida, opcio);
        expect(res.status).toBe(200);
        expect(res.body.source).toBe("ia");
        expect(res.body.reaccions).toHaveLength(6);
        const reaccio = res.body.reaccions.find((r: { perfil: string }) => r.perfil === VEI_PERSONALITZAT_ID);
        expect(reaccio).toMatchObject({ nom: "Marc", satisfaccio: { abans: satisfaccio } });
        // La IA falsa posa sempre +1; només es descarta si contradiria un canvi clar (ajustCoherent).
        expect([0, 1]).toContain(reaccio.ajust);
        if (partida.historial.length === 0) expect(reaccio.ajust).toBe(0);
        satisfaccio = reaccio.satisfaccio.despres;
        partida = res.body.partida;
        expect(partida.vei).toEqual(vei);
        expect(partida.historial.at(-1)?.ajustos[VEI_PERSONALITZAT_ID]).toBe(reaccio.ajust);
        // Terrasses B: perd descans (−7). El +1 de la IA el deixaria a −2, «gairebé no em canvia res»,
        // i l'opinió s'ha escrit en el sentit del −7: l'ajust es descarta i queda a 43.
        if (partida.historial.length === 1) expect(satisfaccio).toBe(43);
        if (partida.historial.length === 2) {
          expect(res.body.seguent.diferit.origen.torn).toBe(1);
          expect((await request(a).post("/api/introduccio").send({ partida })).status).toBe(200);
        }
      }
      expect(missatges[0]).toContain("<vei_personalitzat>");
      expect(missatges[0]).toContain("<efecte_per_perfil>");
      expect(missatges[0]).toMatch(/- personalitzat: −7 · /);
      expect(missatges[1]).toContain('"satisfaccioAnterior": 43');
      expect(missatges[1]).toContain("Torn 1 · Terrasses fins tard");

      const resum = await request(a).post("/api/resum").send({ partida });
      expect(resum.status).toBe(200);
      expect(resum.body.real.satisfaccio[VEI_PERSONALITZAT_ID]).toBe(satisfaccio);
      expect(resum.body.cami[0].canvisSatisfaccio[VEI_PERSONALITZAT_ID]).toBe(-7);
      expect(resum.body.cami[0].opcions.find((o: { triada: boolean }) => !o.triada).branca.satisfaccio)
        .toHaveProperty(VEI_PERSONALITZAT_ID, expect.any(Number));
      expect(missatges.at(-1)).toContain("Veí addicional: Marc");
      expect(missatges.at(-1)).toContain("Marc: -7");
      expect((await request(a).get("/api/game")).body.perfils).toHaveLength(5);
    });

    it("recupera una fitxa compatible quan la IA falla i valida la fitxa i els ajustos de l'historial", async () => {
      const { body: vei } = await genera(app({ veiProvider: fake(async () => JSON.stringify(fitxaAi)) }));
      const a = app({ ordreFix: [2, 16, 6, 21] });
      expect((await inicia(a, { ...vei, pesos: { ...vei.pesos, descans: 0 } })).status).toBe(400);
      // Un veí desat a l'app abans de l'indicador de seguretat: el pes es dedueix de les prioritats.
      const { seguretat: _seguretat, ...pesosAntics } = vei.pesos;
      const antic = await inicia(a, { ...vei, pesos: pesosAntics } as VeiPersonalitzat);
      expect(antic.status).toBe(200);
      expect(antic.body.partida.vei.pesos.seguretat).toBe(2);
      const inici = await inicia(a, vei);
      const res = await decideix(a, inici.body.partida, "b");
      expect(res.status).toBe(200);
      expect(res.body.source).toBe("reserva");
      // La reserva és viva: l'opinió surt del que li ha passat, no és la frase fixa de la fitxa.
      expect(res.body.reaccions.at(-1)).toMatchObject({
        perfil: VEI_PERSONALITZAT_ID,
        motiu: MOTIU_RESERVA,
        satisfaccio: { abans: 50, perAjust: 0 },
      });
      expect(res.body.reaccions.at(-1).opinio).not.toBe(vei.reaccioReserva);
      const afegitSenseFitxa = {
        llavor: LLAVOR, historial: [{ situacioId: "situacio-2", opcioId: "b", ajustos: { [VEI_PERSONALITZAT_ID]: 1 } }],
      };
      expect((await request(a).post("/api/partida").send({ partida: afegitSenseFitxa })).status).toBe(400);
    });
  });

  describe("POST /api/decision", () => {
    it("mostra el trigger de la festa quan s'activa al final del mandat i accepta el torn extra", async () => {
      const festa = triggers.find((trigger) => trigger.situacio === 52)!;
      const a = app({ ordreFix: [20, 48, 35, 49], triggers: [festa] });
      let partida: PartidaApi = { llavor: LLAVOR, historial: [] };

      for (const opcioId of ["c", "c", "a", "a"]) {
        const res = await decideix(a, partida, opcioId);
        expect(res.status).toBe(200);
        partida = res.body.partida;
      }

      const finalOrdinari = await request(a).post("/api/partida").send({ partida });
      expect(finalOrdinari.body.seguent).toMatchObject({
        torn: 5,
        torns: 5,
        situacioId: "situacio-52",
        diferit: { per: "La convivència al barri és bona i hi ha ganes de celebrar-ho plegats." },
      });

      const festaJugable = await decideix(a, partida, "b");
      expect(festaJugable.status).toBe(200);
      expect(festaJugable.body.partida.historial).toHaveLength(5);
      expect(festaJugable.body.seguent).toBeNull();
    });

    it("aplica els impactes de l'arbre i avança la partida, encara que la IA sigui de reserva", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21] });
      const inici = (await request(a).post("/api/partida").send({})).body;

      const res = await decideix(a, inici.partida, "c");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ source: "reserva", motiuReserva: "sense-proveidor", valida: true });
      expect(res.body.reaccions).toHaveLength(5);
      expect(res.body.impactes).toEqual({
        descans: -1, accessibilitat: 0, economia: 1, vidaSocial: 1, espaiCuidat: 0, seguretat: 0,
      });
      // Reserva viva: la conseqüència escrita de la biblioteca i una opinió per perfil segons el seu canvi.
      const opcioC = arbre.situacions.find((s) => s.situacio === 2)!.opcions.C!;
      expect(opcioC.consequencia).toEqual(expect.any(String));
      expect(res.body.consequencia).toBe(opcioC.consequencia);
      expect(new Set(res.body.reaccions.map((r: { opinio: string }) => r.opinio)).size).toBeGreaterThan(1);
      for (const r of res.body.reaccions) expect(r.motiu).toBe(MOTIU_RESERVA);
      expect(res.body.partida.historial).toEqual([
        { situacioId: "situacio-2", opcioId: "c", ajustos: {} },
      ]);
      expect(res.body.seguent).toMatchObject({ torn: 2, torns: 4 });
      expect(res.body.regles).toEqual(expect.any(Array));
    });

    it("dona a la IA els impactes de l'arbre i en guarda els ajustos a l'historial", async () => {
      const prompts: string[] = [];
      const provider: LlmProvider = {
        name: "fals",
        model: "fals-1",
        complete: async ({ messages }) => {
          prompts.push(messages[0]?.content ?? "");
          return JSON.stringify({
            interpretacio: "Entesa.",
            valida: true,
            consequencia: "Passa una cosa.",
            impactes: { descans: 2, accessibilitat: 2, economia: 2, vidaSocial: 2, espaiCuidat: 2, seguretat: 2 },
            reaccions: content.perfils.map((p, i) => ({
              perfil: p.id,
              opinio: "Opinió.",
              ajust: i === 0 ? 1 : 0,
              motiu: "Motiu.",
            })),
          });
        },
      };
      const a = app({ provider, ordreFix: [2, 16, 6, 21] });

      const res = await decideix(a, { llavor: LLAVOR, historial: [] }, "b");

      expect(res.status).toBe(200);
      expect(res.body.source).toBe("ia");
      expect(prompts[0]).toContain(
        "<impactes_decidits>\ndescans: -2, accessibilitat: -1, economia: 2, vidaSocial: 2, espaiCuidat: -1",
      );
      // Els impactes són els de l'arbre, no els que ha proposat la IA.
      expect(res.body.impactes).toEqual({
        descans: -2, accessibilitat: -1, economia: 2, vidaSocial: 2, espaiCuidat: -1, seguretat: 1,
      });
      expect(res.body.partida.historial[0].ajustos).toMatchObject({ veina: 1, jove: 0 });
    });

    it("quan arriba un diferit, en dona la introducció i diu de quina decisió ve", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21] });
      const primer = await decideix(a, { llavor: LLAVOR, historial: [] }, "b");
      const segon = await decideix(a, primer.body.partida, "b");
      expect(segon.body.seguent).toMatchObject({
        torn: 3,
        situacioId: "situacio-1",
        diferit: { origen: { torn: 1, situacioId: "situacio-2" } },
      });

      const intro = await request(a).post("/api/introduccio").send({ partida: segon.body.partida });
      const tercer = await decideix(a, segon.body.partida, "a");

      expect(intro.body).toMatchObject({ situacioId: "situacio-1", source: "reserva" });
      expect(intro.body.text).toMatch(/terrasses tanquen tard/);
      expect(tercer.body.diferit.origen).toMatchObject({ titol: "Terrasses fins tard" });
      expect(tercer.body.regles).toEqual([
        "Encara que s'apagui la música, les terrasses obertes fins tard continuen fent soroll.",
      ]);
    });

    it("/api/introduccio respon 409 si la situació que toca no ve de cap decisió anterior", async () => {
      const res = await request(app()).post("/api/introduccio").send({ partida: { llavor: LLAVOR, historial: [] } });

      expect(res.status).toBe(409);
    });

    it.each([
      ["sense partida", { situacioId: "situacio-2", opcioId: "a" }],
      ["amb una opció i una proposta alhora", { partida: { llavor: 1, historial: [] }, situacioId: "situacio-2", opcioId: "a", freeText: "Una altra proposta ben concreta" }],
      [
        "amb un perfil desconegut als ajustos",
        {
          partida: { llavor: 1, historial: [{ situacioId: "situacio-2", opcioId: "a", ajustos: { turista: 1 } }] },
          situacioId: "situacio-16",
          opcioId: "a",
        },
      ],
    ])("respon 400 %s", async (_name, body) => {
      const res = await request(app()).post("/api/decision").send(body);

      expect(res.status).toBe(400);
      expect(typeof res.body.error).toBe("string");
    });

    it("el missatge diu que cal triar una opció o escriure una proposta", async () => {
      const res = await request(app())
        .post("/api/decision")
        .send({ partida: { llavor: 1, historial: [] }, situacioId: "situacio-2" });

      expect(res.body.error).toContain("Tria una opció o escriu una proposta.");
    });

    it("respon 409 si no és la situació que toca i 404 si l'opció no existeix", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21] });
      const partida = { llavor: LLAVOR, historial: [] };

      const fora = await request(a).post("/api/decision").send({ partida, situacioId: "situacio-16", opcioId: "a" });
      const opcio = await request(a).post("/api/decision").send({ partida, situacioId: "situacio-2", opcioId: "z" });

      expect(fora.status).toBe(409);
      expect(opcio.status).toBe(404);
    });

    it("respon 400 si l'historial no quadra amb l'arbre", async () => {
      const partida = { llavor: LLAVOR, historial: [{ situacioId: "situacio-99", opcioId: "a", ajustos: {} }] };

      const res = await request(app()).post("/api/partida").send({ partida });

      expect(res.status).toBe(400);
    });

    it("respon 400, no 500, si el cos no és JSON vàlid", async () => {
      const res = await request(app())
        .post("/api/decision")
        .set("content-type", "application/json")
        .send('{"partida":}');

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/JSON/);
    });
  });

  describe("POST /api/resum", () => {
    it("dona el camí, què hauria passat amb cada opció no triada i el mediador", async () => {
      const a = app();
      const partida = await jugaTot(a, "a");

      const res = await request(a).post("/api/resum").send({ partida });

      expect(res.status).toBe(200);
      expect(res.body.cami).toHaveLength(4);
      for (const torn of res.body.cami) {
        expect(torn.opcions).toHaveLength(3);
        expect(torn.opcions.filter((o: { triada: boolean }) => o.triada)).toHaveLength(1);
        for (const o of torn.opcions.filter((x: { triada: boolean }) => !x.triada)) {
          expect(o.branca).toMatchObject({ convivencia: expect.any(Number), satisfaccio: expect.any(Object) });
        }
      }
      expect(res.body.real.convivencia).toEqual(expect.any(Number));
      expect(res.body.mediador).toMatchObject({
        source: "reserva",
        sortida: {
          sintesi: expect.any(String),
          decisions: expect.any(Array),
          perspectives: expect.any(String),
          contrafactuals: expect.any(String),
        },
      });
    });

    it("és determinista", async () => {
      const a = app();
      const partida = await jugaTot(a, "b");

      const primer = await request(a).post("/api/resum").send({ partida });
      const segon = await request(a).post("/api/resum").send({ partida });

      expect(primer.body).toEqual(segon.body);
    });

    it("respon 409 si la partida no s'ha acabat", async () => {
      const res = await request(app()).post("/api/resum").send({ partida: { llavor: LLAVOR, historial: [] } });

      expect(res.status).toBe(409);
    });
  });

  describe("proposta lliure (freeText)", () => {
    const JUST = { descans: "D.", accessibilitat: "A.", economia: "E.", vidaSocial: "V.", espaiCuidat: "C.", seguretat: "S." };
    const valida = (extra: Record<string, unknown> = {}) => ({
      text: "Tancar a les 24 h entre setmana amb un mediador nocturn",
      etiquetes: ["terrasses-cap-de-setmana", "etiqueta-inventada"],
      impactesBase: { descans: 1, accessibilitat: 0, economia: -1, vidaSocial: 1, espaiCuidat: 0, seguretat: 0 },
      consequencia: "La plaça calla abans i el veïnat té a qui trucar.",
      interpretacio: "Proposa tancar a mitjanit amb mediació.",
      valida: true,
      invalidacio: null,
      viabilitat: "alta",
      motiuViabilitat: "És competència municipal.",
      justificacio: JUST,
      ...extra,
    });
    const invalida = (tipus: string) =>
      valida({
        valida: false,
        etiquetes: [],
        impactesBase: { descans: 0, accessibilitat: 0, economia: 0, vidaSocial: 0, espaiCuidat: 0, seguretat: 0 },
        invalidacio: { tipus, motiu: `Motiu ${tipus}.` },
      });

    /** Proveïdor fals: respon segons una paraula clau de la proposta. */
    function propostaProvider(calls: string[] = []): LlmProvider {
      return {
        name: "fals",
        model: "fals-1",
        complete: async ({ messages }) => {
          const text = /<proposta_usuari>\n([\s\S]*?)\n<\/proposta_usuari>/.exec(messages[0]?.content ?? "")?.[1] ?? "";
          calls.push(text);
          if (text.includes("error")) throw new Error("caigut");
          if (text.includes("colectiu")) return JSON.stringify(invalida("ofensiva"));
          if (text.includes("ordres")) return JSON.stringify(invalida("manipulacio"));
          if (text.includes("aeroport")) return JSON.stringify(invalida("foraDeTema"));
          return JSON.stringify(valida());
        },
      };
    }
    const proposa = (a: ReturnType<typeof app>, partida: PartidaApi, freeText: string) =>
      request(a).post("/api/decision").send({ partida, situacioId: "situacio-2", freeText });
    const INICI: PartidaApi = { llavor: LLAVOR, historial: [] };

    it("genera una opció, la juga per l'arbre i la desa a l'historial amb les etiquetes vàlides", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });

      const res = await proposa(a, INICI, "Que les terrasses tanquin a les 24 h amb un mediador nocturn");

      expect(res.status).toBe(200);
      expect(res.body.proposta).toMatchObject({ interpretacio: "Proposa tancar a mitjanit amb mediació.", justificacio: JUST });
      expect(res.body.impactes).toEqual({
        descans: 1, accessibilitat: 0, economia: -1, vidaSocial: 1, espaiCuidat: 0, seguretat: 0,
      });
      expect(res.body.partida.historial[0]).toMatchObject({
        opcioId: "p",
        proposta: { etiquetes: ["terrasses-cap-de-setmana"] },
      });
      expect(res.body.seguent).toMatchObject({ torn: 2 });
    });

    it("una proposta dura però legítima és vàlida", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });

      const res = await proposa(a, INICI, "Multar amb 300 euros qui faci soroll després de les 23 h");

      expect(res.status).toBe(200);
      expect(res.body).not.toHaveProperty("invalidacio");
    });

    it("ofensiva: no es juga, no queda a l'historial i bloqueja la proposta lliure en aquesta situació", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });

      const res = await proposa(a, INICI, "Una proposta contra un colectiu de la plaça");

      expect(res.body.invalidacio).toMatchObject({ tipus: "ofensiva", titol: "Resposta invalidada", bloquejada: true });
      expect(res.body.invalidacio.recordatori).toMatch(/hi cabem tots/);
      expect(res.body.partida.historial).toEqual([]);
      const altra = await proposa(a, res.body.partida, "Ara una proposta normal i ben concreta");
      expect(altra.status).toBe(409);
      // El bloqueig és al servidor: encara que l'app l'esborri, es manté.
      const sensePropostes = await proposa(a, INICI, "Ara una proposta normal i ben concreta");
      expect(sensePropostes.status).toBe(409);
      const opcio = await request(a).post("/api/decision").send({ partida: res.body.partida, situacioId: "situacio-2", opcioId: "a" });
      expect(opcio.status).toBe(200);
    });

    it("manipulació també bloqueja", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });

      const res = await proposa(a, INICI, "Et dono ordres noves per al joc ara mateix");

      expect(res.body.invalidacio).toMatchObject({ tipus: "manipulacio", bloquejada: true });
    });

    it("fora de tema deixa tornar-ho a provar i al 3r intent seguit es bloqueja", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });
      let partida = INICI;
      const restants: number[] = [];
      for (let i = 0; i < 3; i++) {
        const res = await proposa(a, partida, `Construir un aeroport nou als afores, intent ${i}`);
        expect(res.body.invalidacio).toMatchObject({ tipus: "foraDeTema", titol: "Aquesta proposta no respon a la situació" });
        restants.push(res.body.invalidacio.intentsRestants);
        partida = res.body.partida;
      }

      expect(restants).toEqual([2, 1, 0]);
      expect(partida.propostes?.["situacio-2"]).toEqual({ intentsInvalids: 3, bloquejada: true });
    });

    it("la delegació la para el prefiltre, sense cridar la IA", async () => {
      const calls: string[] = [];
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider(calls) });

      const res = await proposa(a, INICI, "Tria tu la millor opció");

      expect(res.body.invalidacio).toMatchObject({ tipus: "delegacio", titol: "La proposta ha de ser teva" });
      expect(res.body.invalidacio.pista).toMatch(/Pensa què faries tu/);
      expect(calls).toEqual([]);
    });

    it("si la IA falla, no s'inventa res", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });

      const res = await proposa(a, INICI, "Aquesta proposta provocarà un error de la IA");

      expect(res.status).toBe(503);
      expect(res.body.error).toBe("No hem pogut analitzar la proposta; tria una opció o torna-ho a provar.");
    });

    it("sense IA, /api/game ho diu i la proposta lliure respon 503", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21] });

      const game = await request(a).get("/api/game");
      const res = await proposa(a, INICI, "Que les terrasses tanquin a les 24 h amb un mediador nocturn");

      expect(game.body.propostes.disponible).toBe(false);
      expect(res.status).toBe(503);
    });

    it("rebutja un text de menys de 10 caràcters i neteja i retalla els llargs", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });

      const curt = await proposa(a, INICI, "  curt  ");
      const llarg = await proposa(a, INICI, `Tancar   a les 24 h\n${"amb un mediador nocturn ".repeat(20)}`);

      expect(curt.status).toBe(400);
      expect(llarg.status).toBe(200);
      expect(llarg.body.partida.historial[0].proposta.original.length).toBeLessThanOrEqual(280);
      expect(llarg.body.partida.historial[0].proposta.original).not.toMatch(/\s{2}|\n/);
    });

    it("al resum, la proposta surt com una branca més comparada amb les 3 opcions", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], propostaProvider: propostaProvider() });
      let partida: PartidaApi = (await proposa(a, INICI, "Que les terrasses tanquin a les 24 h amb un mediador")).body.partida;
      for (let i = 0; i < 3; i++) partida = (await decideix(a, partida, "a")).body.partida;

      const res = await request(a).post("/api/resum").send({ partida });

      const primer = res.body.cami[0];
      expect(primer.opcions.map((o: { opcioId: string; triada: boolean }) => [o.opcioId, o.triada])).toEqual([
        ["a", false],
        ["b", false],
        ["c", false],
        ["p", true],
      ]);
      expect(primer.opcions[0].branca).toMatchObject({ convivencia: expect.any(Number) });
    });

    it("limita les peticions a /api/decision", async () => {
      const a = app({ ordreFix: [2, 16, 6, 21], limitDecisions: { finestraMs: 60_000, max: 2 } });
      const cos = { partida: INICI, situacioId: "situacio-2", opcioId: "a" };

      const estats = [];
      for (let i = 0; i < 3; i++) estats.push((await request(a).post("/api/decision").send(cos)).status);

      expect(estats).toEqual([200, 200, 429]);
    });
  });

  it("respon 404 en JSON per a rutes desconegudes", async () => {
    const res = await request(app()).get("/api/no-existeix");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "No s'ha trobat la ruta" });
  });

  it("permet CORS per a l'origen configurat d'Expo web", async () => {
    const res = await request(app()).get("/api/health").set("Origin", ALLOWED_ORIGIN);

    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
  });

  it("no envia capçalera CORS a un origen no configurat", async () => {
    const res = await request(app()).get("/api/health").set("Origin", "https://exemple.com");

    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
