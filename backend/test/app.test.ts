import path from "node:path";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadContent } from "../src/content/loadContent.js";
import type { GameContent } from "../src/content/schemas.js";

const CONTENT_DIR = path.resolve(import.meta.dirname, "../../content");
const ALLOWED_ORIGIN = "http://localhost:8081";

describe("API", () => {
  let content: GameContent;

  beforeAll(async () => {
    content = await loadContent(CONTENT_DIR);
  });

  const app = () => createApp({ content, corsOrigins: [ALLOWED_ORIGIN], aiMode: "reserva" });

  it("GET /api/health respon ok i el mode de la IA", async () => {
    const res = await request(app()).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, aiMode: "reserva" });
  });

  it("GET /api/game serveix els 5 perfils amb la fitxa completa", async () => {
    const res = await request(app()).get("/api/game");

    expect(res.status).toBe(200);
    expect(res.body.perfils).toHaveLength(5);
    expect(res.body.perfils[0]).toMatchObject({
      id: "veina",
      nom: "Veïna",
      pesos: { descans: 2 },
    });
    expect(res.body.indicadors).toHaveLength(4);
    expect(res.body.situacions).toHaveLength(2);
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
