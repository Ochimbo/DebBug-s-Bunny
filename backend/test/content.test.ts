import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContentError, loadContent, loadReactionsPrompt } from "../src/content/loadContent.js";

const REAL_CONTENT_DIR = path.resolve(import.meta.dirname, "../../content");

async function readRealJson(relativePath: string): Promise<unknown> {
  const raw = await readFile(path.join(REAL_CONTENT_DIR, relativePath), "utf8");
  return JSON.parse(raw);
}

/** Copia el contingut real a una carpeta temporal, aplicant-hi canvis per fitxer. */
async function writeFixture(
  dir: string,
  overrides: Partial<Record<"profiles" | "indicators", unknown>> = {},
): Promise<void> {
  const profiles = overrides.profiles ?? (await readRealJson("profiles.json"));
  const indicators = overrides.indicators ?? (await readRealJson("indicators.json"));
  const scenario = await readRealJson("scenarios/soroll-placa.json");
  await mkdir(path.join(dir, "scenarios"), { recursive: true });
  await writeFile(path.join(dir, "profiles.json"), JSON.stringify(profiles));
  await writeFile(path.join(dir, "indicators.json"), JSON.stringify(indicators));
  await writeFile(path.join(dir, "scenarios", "soroll-placa.json"), JSON.stringify(scenario));
}

describe("loadContent amb el contingut real", () => {
  it("carrega els 5 perfils amb la seva fitxa", async () => {
    const content = await loadContent(REAL_CONTENT_DIR);

    expect(content.perfils.map((p) => p.id)).toEqual([
      "veina",
      "jove",
      "comerciant",
      "gran",
      "mobilitatReduida",
    ]);
    for (const perfil of content.perfils) {
      expect(perfil.necessitats.length).toBeGreaterThan(0);
      expect(perfil.molesties.length).toBeGreaterThan(0);
      expect(perfil.horaris).not.toBe("");
      expect(perfil.edat).toBeGreaterThan(0);
      expect(perfil.reaccioReserva).not.toBe("");
    }
  });

  it("té els pesos de 0 a 3 de l'especificació", async () => {
    const content = await loadContent(REAL_CONTENT_DIR);
    const pesos = Object.fromEntries(
      content.perfils.map((p) => [
        p.id,
        [p.pesos.descans, p.pesos.accessibilitat, p.pesos.economia, p.pesos.vidaSocial, p.pesos.espaiCuidat],
      ]),
    );

    expect(pesos).toEqual({
      veina: [3, 1, 1, 1, 2],
      jove: [1, 1, 1, 3, 1],
      comerciant: [1, 1, 3, 2, 2],
      gran: [3, 2, 0, 1, 2],
      mobilitatReduida: [1, 3, 0, 1, 2],
    });
  });

  it("carrega els 6 indicadors i marca la convivència com a calculada", async () => {
    const content = await loadContent(REAL_CONTENT_DIR);

    expect(content.indicadors.map((i) => i.id)).toEqual([
      "descans",
      "accessibilitat",
      "economia",
      "vidaSocial",
      "espaiCuidat",
      "convivencia",
    ]);
    expect(content.indicadors.find((i) => i.id === "convivencia")?.origen).toBe("calculat");
  });

  it("carrega el prompt de reaccions amb el lloc per a les fitxes", async () => {
    const prompt = await loadReactionsPrompt(REAL_CONTENT_DIR);

    expect(prompt).toContain("{{PERFILS}}");
    expect(prompt).toContain("<resposta_usuari>");
  });

  it("carrega les 2 situacions ordenades per id", async () => {
    const content = await loadContent(REAL_CONTENT_DIR);

    expect(content.situacions.map((s) => s.id)).toEqual(["soroll-placa", "terrassa-vorera"]);
  });
});

describe("loadContent amb contingut invàlid", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "la-placa-content-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("rebutja un pes fora del rang 0…3 i diu quin fitxer falla", async () => {
    const profiles = (await readRealJson("profiles.json")) as Array<Record<string, unknown>>;
    const broken = profiles.map((p, i) =>
      i === 0
        ? { ...p, pesos: { descans: 4, accessibilitat: 0, economia: 0, vidaSocial: 0, espaiCuidat: 0 } }
        : p,
    );
    await writeFixture(dir, { profiles: broken });

    await expect(loadContent(dir)).rejects.toThrow(ContentError);
    await expect(loadContent(dir)).rejects.toThrow(/profiles\.json/);
  });

  it("rebutja perfils amb ids repetits", async () => {
    const profiles = (await readRealJson("profiles.json")) as Array<Record<string, unknown>>;
    const duplicated = [...profiles, profiles[0]];
    await writeFixture(dir, { profiles: duplicated });

    await expect(loadContent(dir)).rejects.toThrow(/repetit/);
  });

  it("rebutja que falti algun indicador", async () => {
    const indicators = (await readRealJson("indicators.json")) as Array<{ id: string }>;
    await writeFixture(dir, { indicators: indicators.filter((i) => i.id !== "economia") });

    await expect(loadContent(dir)).rejects.toThrow(/economia/);
  });

  it("rebutja un prompt de reaccions sense el lloc per a les fitxes", async () => {
    await mkdir(path.join(dir, "prompts"), { recursive: true });
    await writeFile(path.join(dir, "prompts", "reaccions.md"), "Prompt sense fitxes");

    await expect(loadReactionsPrompt(dir)).rejects.toThrow(/\{\{PERFILS\}\}/);
  });

  it("rebutja un JSON mal format", async () => {
    await writeFixture(dir);
    await writeFile(path.join(dir, "profiles.json"), "{ això no és json");

    await expect(loadContent(dir)).rejects.toThrow(/profiles\.json/);
  });
});
