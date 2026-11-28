import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContentError, loadContent } from "../src/content/loadContent.js";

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
      "persona-gran",
      "mobilitat-reduida",
    ]);
    for (const perfil of content.perfils) {
      expect(perfil.necessitats.length).toBeGreaterThan(0);
      expect(perfil.molesties.length).toBeGreaterThan(0);
      expect(perfil.horaris).not.toBe("");
      expect(Object.keys(perfil.pesos).sort()).toEqual(["accessibilitat", "descans", "economia"]);
    }
  });

  it("carrega els 4 indicadors i marca la convivència com a calculada", async () => {
    const content = await loadContent(REAL_CONTENT_DIR);

    expect(content.indicadors.map((i) => i.id)).toEqual([
      "descans",
      "accessibilitat",
      "economia",
      "convivencia",
    ]);
    expect(content.indicadors.find((i) => i.id === "convivencia")?.origen).toBe("calculat");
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

  it("rebutja un pes fora del rang −2…+2 i diu quin fitxer falla", async () => {
    const profiles = (await readRealJson("profiles.json")) as Array<Record<string, unknown>>;
    const broken = profiles.map((p, i) =>
      i === 0 ? { ...p, pesos: { descans: 5, accessibilitat: 0, economia: 0 } } : p,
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

  it("rebutja un JSON mal format", async () => {
    await writeFixture(dir);
    await writeFile(path.join(dir, "profiles.json"), "{ això no és json");

    await expect(loadContent(dir)).rejects.toThrow(/profiles\.json/);
  });
});
