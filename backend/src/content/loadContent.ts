import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  GAME_FILE,
  gameSelectionSchema,
  LIBRARY_FILE,
  libraryProblems,
  librarySchema,
  selectScenarios,
} from "./library.js";
import { indicatorsSchema, profilesSchema, type GameContent, type Scenario } from "./schemas.js";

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

/** Situacions de la partida: les de `partida.json`, agafades de la biblioteca. */
async function loadScenarios(contentDir: string, profileIds: readonly string[]): Promise<Scenario[]> {
  const libraryFile = path.join(contentDir, LIBRARY_FILE);
  const gameFile = path.join(contentDir, GAME_FILE);
  const [library, selection] = await Promise.all([
    parseFile(libraryFile, librarySchema),
    parseFile(gameFile, gameSelectionSchema),
  ]);
  const problems = libraryProblems(library, profileIds);
  if (problems.length > 0) {
    throw new ContentError(libraryFile, problems.join("\n"));
  }
  try {
    return selectScenarios(library, selection);
  } catch (error) {
    throw new ContentError(gameFile, (error as Error).message);
  }
}

/** Llegeix i valida tot el contingut del joc. Falla de seguida si alguna cosa no quadra. */
export async function loadContent(contentDir: string): Promise<GameContent> {
  const [perfils, indicadors] = await Promise.all([
    parseFile(path.join(contentDir, "profiles.json"), profilesSchema),
    parseFile(path.join(contentDir, "indicators.json"), indicatorsSchema),
  ]);
  const situacions = await loadScenarios(
    contentDir,
    perfils.map((p) => p.id),
  );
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
