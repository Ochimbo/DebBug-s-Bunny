import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  indicatorsSchema,
  profilesSchema,
  scenarioSchema,
  type GameContent,
  type Scenario,
} from "./schemas.js";

/** Error de contingut: indica sempre quin fitxer falla i per què. */
export class ContentError extends Error {
  constructor(
    readonly file: string,
    detail: string,
  ) {
    super(`Contingut invàlid a ${file}:\n${detail}`);
    this.name = "ContentError";
  }
}

async function readJson(file: string): Promise<unknown> {
  let raw: string;
  try {
    raw = await readFile(file, "utf8");
  } catch (error) {
    throw new ContentError(file, `no s'ha pogut llegir (${(error as Error).message})`);
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new ContentError(file, `no és JSON vàlid (${(error as Error).message})`);
  }
}

async function parseFile<T>(file: string, schema: z.ZodType<T>): Promise<T> {
  const result = schema.safeParse(await readJson(file));
  if (!result.success) {
    throw new ContentError(file, z.prettifyError(result.error));
  }
  return result.data;
}

async function loadScenarios(dir: string): Promise<Scenario[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  const scenarios = await Promise.all(
    files.map((f) => parseFile(path.join(dir, f), scenarioSchema)),
  );
  const seen = new Set<string>();
  for (const scenario of scenarios) {
    if (seen.has(scenario.id)) {
      throw new ContentError(dir, `id de situació repetit: «${scenario.id}»`);
    }
    seen.add(scenario.id);
  }
  return scenarios;
}

/** Llegeix i valida tot el contingut del joc. Falla de seguida si alguna cosa no quadra. */
export async function loadContent(contentDir: string): Promise<GameContent> {
  const [perfils, indicadors, situacions] = await Promise.all([
    parseFile(path.join(contentDir, "profiles.json"), profilesSchema),
    parseFile(path.join(contentDir, "indicators.json"), indicatorsSchema),
    loadScenarios(path.join(contentDir, "scenarios")),
  ]);
  return { perfils, indicadors, situacions };
}

/** Lloc del prompt on van les fitxes dels perfils (les omple `buildSystemPrompt`). */
export const PROFILES_PLACEHOLDER = "{{PERFILS}}";

/** Llegeix `prompts/reaccions.md` i comprova que té el lloc per a les fitxes dels perfils. */
export async function loadReactionsPrompt(contentDir: string): Promise<string> {
  const file = path.join(contentDir, "prompts", "reaccions.md");
  let template: string;
  try {
    template = await readFile(file, "utf8");
  } catch (error) {
    throw new ContentError(file, `no s'ha pogut llegir (${(error as Error).message})`);
  }
  if (template.split(PROFILES_PLACEHOLDER).length !== 2) {
    throw new ContentError(file, `ha de contenir ${PROFILES_PLACEHOLDER} exactament una vegada`);
  }
  return template;
}
