import path from "node:path";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createIntroService } from "../src/ai/introduccio.js";
import { createMediadorService } from "../src/ai/mediador.js";
import type { LlmProvider } from "../src/ai/providers.js";
import { createReactionsService } from "../src/ai/reactions.js";
import { createApp } from "../src/app.js";
import type { Arbre } from "../src/content/arbre.js";
import { loadGame } from "../src/content/loadContent.js";
import type { GameContent } from "../src/content/schemas.js";
import { createPartidaService, type PartidaApi } from "../src/partida.js";

const CONTENT_DIR = path.resolve(import.meta.dirname, "../../content");
const ALLOWED_ORIGIN = "http://localhost:8081";
const AI_STATUS = { mode: "reserva" as const, provider: null, model: null };
const LLAVOR = 123;
const silent = { warn: () => {} };

describe("API", () => {
  let content: GameContent;
  let arbre: Arbre;

  beforeAll(async () => {
    ({ content, arbre } = await loadGame(CONTENT_DIR));
  });

  /** App amb el joc de veritat. Sense proveïdor, la IA respon amb la reserva. */
  const app = (options: { provider?: LlmProvider | null; ordreFix?: number[] } = {}) => {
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
    return createApp({
      content,
      corsOrigins: [ALLOWED_ORIGIN],
      ai: AI_STATUS,
      torns: arbreDelJoc.mandat.torns,
      partida: createPartidaService({
        content,
        base: { arbre: arbreDelJoc, perfils: content.perfils, indicadors: content.indicadors },
        reactions,
        intro,
        mediador,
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
    expect(res.body.indicadors).toHaveLength(6);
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

  describe("POST /api/decision", () => {
    it("aplica els impactes de l'arbre i avança la partida, encara que la IA sigui de reserva", async () => {
      const a = app();
      const inici = (await request(a).post("/api/partida").send({})).body;

      const res = await decideix(a, inici.partida, "a");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ source: "reserva", motiuReserva: "sense-proveidor", valida: true });
      expect(res.body.reaccions).toHaveLength(5);
      expect(Object.values(res.body.impactes).some((v) => v !== 0)).toBe(true);
      expect(res.body.partida.historial).toEqual([
        { situacioId: inici.seguent.situacioId, opcioId: "a", ajustos: {} },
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
            impactes: { descans: 2, accessibilitat: 2, economia: 2, vidaSocial: 2, espaiCuidat: 2 },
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
      expect(res.body.impactes).toEqual({ descans: -2, accessibilitat: -1, economia: 2, vidaSocial: 2, espaiCuidat: -1 });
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
      ["amb text lliure", { partida: { llavor: 1, historial: [] }, situacioId: "situacio-2", opcioId: "a", resposta: "Altra cosa" }],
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

    it("el missatge diu que no hi ha text lliure", async () => {
      const res = await request(app())
        .post("/api/decision")
        .send({ partida: { llavor: 1, historial: [] }, situacioId: "situacio-2", opcioId: "a", resposta: "Altra cosa" });

      expect(res.body.error).toContain("No hi ha text lliure");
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