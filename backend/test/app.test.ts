import path from "node:path";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createReactionsService } from "../src/ai/reactions.js";
import type { LlmProvider } from "../src/ai/providers.js";
import { createApp } from "../src/app.js";
import { loadContent } from "../src/content/loadContent.js";
import type { GameContent } from "../src/content/schemas.js";
import { createDecider } from "../src/decision.js";

const CONTENT_DIR = path.resolve(import.meta.dirname, "../../content");
const ALLOWED_ORIGIN = "http://localhost:8081";
const AI_STATUS = { mode: "reserva" as const, provider: null, model: null };

describe("API", () => {
  let content: GameContent;

  beforeAll(async () => {
    content = await loadContent(CONTENT_DIR);
  });

  /** App amb el nucli de veritat; sense proveïdor, la IA respon sempre amb la reserva. */
  const app = (provider: LlmProvider | null = null) =>
    createApp({
      content,
      corsOrigins: [ALLOWED_ORIGIN],
      ai: AI_STATUS,
      decide: createDecider({
        content,
        reactions: createReactionsService({
          provider,
          mode: "ia",
          profiles: content.perfils,
          systemPrompt: "PROMPT",
          timeoutMs: 1000,
          logger: { warn: () => {} },
        }),
      }),
    });

  it("GET /api/health respon ok i l'estat de la IA", async () => {
    const res = await request(app()).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, aiMode: "reserva", aiProvider: null, aiModel: null });
  });

  it("GET /api/game serveix els 5 perfils amb la fitxa completa", async () => {
    const res = await request(app()).get("/api/game");

    expect(res.status).toBe(200);
    expect(res.body.perfils).toHaveLength(5);
    expect(res.body.perfils[0]).toMatchObject({ id: "veina", nom: "Núria", pesos: { descans: 3 } });
    expect(res.body.indicadors).toHaveLength(6);
    expect(res.body.situacions).toHaveLength(2);
  });

  describe("POST /api/decision", () => {
    it("respon amb la reserva identificada si no hi ha IA, sense moure els números", async () => {
      const res = await request(app())
        .post("/api/decision")
        .send({ situacioId: "situacio-2", opcioId: "a" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ source: "reserva", motiuReserva: "sense-proveidor", valida: true });
      expect(res.body.reaccions).toHaveLength(5);
      expect(res.body.reaccions[0].opinio).toBe(content.perfils[0]?.reaccioReserva);
      expect(res.body.convivencia.despres.valor).toBe(50);
    });

    it("fa servir la resposta de la IA i la situació del contingut", async () => {
      const prompts: string[] = [];
      const provider: LlmProvider = {
        name: "fals",
        model: "fals-1",
        complete: async ({ messages }) => {
          prompts.push(messages[0]?.content ?? "");
          return JSON.stringify({
            interpretacio: "Tancar a les 23 h.",
            valida: true,
            consequencia: "Hi ha menys soroll.",
            impactes: { descans: 1, accessibilitat: 0, economia: -1, vidaSocial: -1, espaiCuidat: 0 },
            reaccions: content.perfils.map((p) => ({ perfil: p.id, opinio: "D'acord.", ajust: 0, motiu: "Motiu." })),
          });
        },
      };

      const res = await request(app(provider))
        .post("/api/decision")
        .send({ situacioId: "situacio-2", opcioId: "a" });

      expect(res.status).toBe(200);
      expect(res.body.source).toBe("ia");
      expect(res.body.indicadors.despres).toMatchObject({ descans: 55, economia: 45, vidaSocial: 45 });
      expect(prompts[0]).toContain("Terrasses fins tard");
    });

    it("accepta l'estat de la decisió anterior", async () => {
      const estat = {
        indicadors: { descans: 70, accessibilitat: 50, economia: 40, vidaSocial: 40, espaiCuidat: 55 },
        satisfaccio: { veina: 80, jove: 20, comerciant: 30, gran: 90, mobilitatReduida: 60 },
      };

      const res = await request(app())
        .post("/api/decision")
        .send({ situacioId: "situacio-16", opcioId: "b", estat });

      expect(res.status).toBe(200);
      expect(res.body.indicadors.abans).toEqual(estat.indicadors);
      expect(res.body.estat).toEqual(estat);
    });

    it.each([
      ["sense opció", { situacioId: "situacio-2" }],
      ["sense situació", { opcioId: "a" }],
      [
        "amb un estat incomplet",
        { situacioId: "situacio-2", opcioId: "a", estat: { indicadors: { descans: 50 }, satisfaccio: {} } },
      ],
    ])("respon 400 %s", async (_name, body) => {
      const res = await request(app()).post("/api/decision").send(body);

      expect(res.status).toBe(400);
      expect(typeof res.body.error).toBe("string");
    });

    it("respon 400 amb un missatge net si falta l'opció", async () => {
      const res = await request(app()).post("/api/decision").send({ situacioId: "situacio-2" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("opcioId: Tria una opció.");
    });

    it("respon 400, no 500, si el cos no és JSON vàlid", async () => {
      const res = await request(app())
        .post("/api/decision")
        .set("content-type", "application/json")
        .send('{"situacioId":"situacio-2","estat":}');

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/JSON/);
    });

    it("amb una opció, la IA rep el text de l'opció", async () => {
      const prompts: string[] = [];
      const provider: LlmProvider = {
        name: "fals",
        model: "fals-1",
        complete: async ({ messages }) => {
          prompts.push(messages[0]?.content ?? "");
          return "no és json";
        },
      };

      const res = await request(app(provider)).post("/api/decision").send({ situacioId: "situacio-2", opcioId: "a" });

      expect(res.status).toBe(200);
      expect(prompts[0]).toContain("<resposta_usuari>\nMantenir l'horari actual\n</resposta_usuari>");
    });

    it.each([
      ["sola", { situacioId: "situacio-2", resposta: "Tancar les terrasses a les 23 h" }],
      ["amb una opció", { situacioId: "situacio-2", opcioId: "a", resposta: "Una altra cosa" }],
    ])("rebutja una proposta escrita %s: no hi ha text lliure", async (_name, body) => {
      const res = await request(app()).post("/api/decision").send(body);

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("No hi ha text lliure");
    });

    it("respon 404 si l'opció no és de la situació", async () => {
      const res = await request(app()).post("/api/decision").send({ situacioId: "situacio-2", opcioId: "z" });

      expect(res.status).toBe(404);
    });

    it("respon 404 si la situació no existeix", async () => {
      const res = await request(app())
        .post("/api/decision")
        .send({ situacioId: "no-existeix", opcioId: "a" });

      expect(res.status).toBe(404);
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
