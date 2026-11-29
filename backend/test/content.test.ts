import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { librarySchema } from "../src/content/library.js";
import { ContentError, loadContent, loadGame, loadReactionsPrompt } from "../src/content/loadContent.js";

const REAL_CONTENT_DIR = path.resolve(import.meta.dirname, "../../content");

async function readRealJson(relativePath: string): Promise<unknown> {
  const raw = await readFile(path.join(REAL_CONTENT_DIR, relativePath), "utf8");
  return JSON.parse(raw);
}

const FIXTURE_FILES = {
  profiles: "profiles.json",
  indicators: "indicators.json",
  library: "hackeps_50_situacions.json",
  arbre: "arbre.json",
  actuacions: "actuacions.json",
  triggers: "situacions_triggers.json",
} as const;

/** Copia el contingut real a una carpeta temporal, aplicant-hi canvis per fitxer. */
async function writeFixture(
  dir: string,
  overrides: Partial<Record<keyof typeof FIXTURE_FILES, unknown>> = {},
): Promise<void> {
  for (const [key, file] of Object.entries(FIXTURE_FILES) as Array<[keyof typeof FIXTURE_FILES, string]>) {
    const data = overrides[key] ?? (await readRealJson(file));
    await writeFile(path.join(dir, file), JSON.stringify(data));
  }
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
        [
          p.pesos.descans,
          p.pesos.accessibilitat,
          p.pesos.economia,
          p.pesos.vidaSocial,
          p.pesos.espaiCuidat,
          p.pesos.seguretat,
        ],
      ]),
    );

    expect(pesos).toEqual({
      veina: [3, 1, 1, 1, 2, 3],
      jove: [1, 1, 1, 3, 1, 1],
      comerciant: [1, 1, 3, 2, 2, 1],
      gran: [2, 2, 1, 2, 2, 2],
      mobilitatReduida: [1, 3, 1, 2, 2, 2],
    });
  });

  it("carrega els 7 indicadors, amb la seguretat percebuda, i marca la convivència com a calculada", async () => {
    const content = await loadContent(REAL_CONTENT_DIR);

    expect(content.indicadors.map((i) => i.id)).toEqual([
      "descans",
      "accessibilitat",
      "economia",
      "vidaSocial",
      "espaiCuidat",
      "seguretat",
      "convivencia",
    ]);
    expect(content.indicadors.find((i) => i.id === "convivencia")?.origen).toBe("calculat");
  });

  it("carrega el prompt de reaccions amb el lloc per a les fitxes", async () => {
    const prompt = await loadReactionsPrompt(REAL_CONTENT_DIR);

    expect(prompt).toContain("{{PERFILS}}");
    expect(prompt).toContain("<resposta_usuari>");
  });

  it("inclou tota la biblioteca al mandat i carrega el text de cada situació i opció", async () => {
    const library = librarySchema.parse(await readRealJson(FIXTURE_FILES.library));
    const { content, arbre, triggers } = await loadGame(REAL_CONTENT_DIR);

    expect(new Set(arbre.mandat.situacions)).toEqual(new Set(library.map((s) => s.id)));
    expect(content.situacions).toHaveLength(library.length + 2);
    const byId = new Map(content.situacions.map((s) => [s.id, s]));
    for (const s of library) {
      expect(byId.get(`situacio-${s.id}`)).toMatchObject({
        categoria: s.categoria,
        titol: s.titol,
        context: s.situacio,
        opcions: s.opcions.map((o) => ({ id: o.id.toLowerCase(), text: o.accio })),
      });
    }
    expect(content.situacions.find((s) => s.id === "situacio-51")?.titol).toBe("Com finançar la nova actuació?");
    expect(content.situacions.find((s) => s.id === "situacio-52")?.titol).toBe(
      "Una festa per celebrar la convivència",
    );
    expect(triggers).toHaveLength(2);
    expect(triggers[0]).toMatchObject({
      id: "economia-per-sota-del-llindar",
      si: { indicador: "economia", menorQue: 40 },
      situacio: { id: 51 },
    });
    expect(triggers[1]).toMatchObject({
      id: "festa-amb-bona-convivencia",
      si: { indicador: "convivencia", majorQue: 60 },
      situacio: { id: 52 },
    });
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

  /** L'arbre real amb un canvi a la primera regla de «Terrasses fins tard», opció A. */
  async function arbreAmbRegla(si: unknown): Promise<unknown> {
    const arbre = (await readRealJson(FIXTURE_FILES.arbre)) as {
      situacions: Array<{ opcions: Record<string, { regles: Array<{ si: unknown }> }> }>;
    };
    arbre.situacions[0]!.opcions.A!.regles[0]!.si = si;
    return arbre;
  }

  it("rebutja un arbre amb una situació que no és a la biblioteca", async () => {
    const arbre = (await readRealJson(FIXTURE_FILES.arbre)) as { mandat: { situacions: number[] } };
    arbre.mandat.situacions = [...arbre.mandat.situacions, 999];
    await writeFixture(dir, { arbre });

    await expect(loadContent(dir)).rejects.toThrow(/arbre\.json[\s\S]*999/);
  });

  it("rebutja una condició amb una etiqueta que no té cap opció", async () => {
    await writeFixture(dir, { arbre: await arbreAmbRegla({ historialInclou: "etiqueta-inventada" }) });

    await expect(loadContent(dir)).rejects.toThrow(/etiqueta «etiqueta-inventada»/);
  });

  it("rebutja una condició escrita com a text: només s'accepta JSON estructurat", async () => {
    await writeFixture(dir, { arbre: await arbreAmbRegla("descans < 40") });

    await expect(loadContent(dir)).rejects.toThrow(/arbre\.json/);
  });

  it("rebutja una biblioteca que parla d'un perfil que no existeix", async () => {
    const library = (await readRealJson(FIXTURE_FILES.library)) as Array<Record<string, unknown>>;
    const broken = library.map((s, i) =>
      i === 0 ? { ...s, perfils: [...(s.perfils as unknown[]), { id: "turista", nom: "Turista" }] } : s,
    );
    await writeFixture(dir, { library: broken });

    await expect(loadContent(dir)).rejects.toThrow(/perfil desconegut «turista»/);
  });

  it("rebutja una situació activada per trigger amb dades incompletes", async () => {
    const triggers = (await readRealJson(FIXTURE_FILES.triggers)) as {
      triggers: Array<Record<string, unknown>>;
    };
    const situation = triggers.triggers[0]!.situacio as Record<string, unknown>;
    delete situation.perfils;
    await writeFixture(dir, { triggers });

    await expect(loadGame(dir)).rejects.toThrow(/situacions_triggers\.json/);
  });

  it("rebutja una situació de trigger que no té fitxa a l'arbre", async () => {
    const triggers = (await readRealJson(FIXTURE_FILES.triggers)) as {
      triggers: Array<{ situacio: { id: number } }>;
    };
    triggers.triggers[0]!.situacio.id = 999;
    await writeFixture(dir, { triggers });

    await expect(loadGame(dir)).rejects.toThrow(/situacions_triggers\.json[\s\S]*no és a l'arbre/);
  });

  it("rebutja un arbre amb una etiqueta que no és a actuacions.json", async () => {
    const actuacions = (await readRealJson(FIXTURE_FILES.actuacions)) as { actuacions: Array<{ id: string }> };
    actuacions.actuacions = actuacions.actuacions.filter((a) => a.id !== "terrasses-cada-dia");
    await writeFixture(dir, { actuacions });

    await expect(loadContent(dir)).rejects.toThrow(/actuacions\.json[\s\S]*terrasses-cada-dia/);
  });

  it("rebutja un JSON mal format", async () => {
    await writeFixture(dir);
    await writeFile(path.join(dir, "profiles.json"), "{ això no és json");

    await expect(loadContent(dir)).rejects.toThrow(/profiles\.json/);
  });

  it("rebutja el JSON mal format del fitxer de triggers", async () => {
    await writeFixture(dir);
    await writeFile(path.join(dir, FIXTURE_FILES.triggers), "{ això no és json");

    await expect(loadGame(dir)).rejects.toThrow(/situacions_triggers\.json/);
  });
});
