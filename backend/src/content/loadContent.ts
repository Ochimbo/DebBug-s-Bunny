import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  ACTUACIONS_FILE,
  actuacionsSchema,
  ARBRE_FILE,
  arbreProblems,
  arbreSchema,
  etiquetesSenseActuacio,
  type Actuacio,
  type Arbre,
} from "./arbre.js";
import { LIBRARY_FILE, libraryProblems, librarySchema, toScenario, type LibrarySituation } from "./library.js";
import { indicatorsSchema, profilesSchema, type GameContent, type Scenario } from "./schemas.js";
import { triggerFileSchema, triggerProblems, TRIGGERS_FILE, type Trigger } from "./triggers.js";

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

/**
 * Copia a cada opció de l'arbre l'impacte directe per perfil i la conseqüència escrita de la
 * biblioteca. Retorna un arbre nou; no modifica el que s'ha llegit.
 */
export function ambDadesDeBiblioteca(arbre: Arbre, biblioteca: ReadonlyMap<number, LibrarySituation>): Arbre {
  return {
    ...arbre,
    situacions: arbre.situacions.map((situacio) => {
      const opcionsBiblioteca = biblioteca.get(situacio.situacio)?.opcions ?? [];
      return {
        ...situacio,
        opcions: Object.fromEntries(
          Object.entries(situacio.opcions).map(([id, opcio]) => {
            const deBiblioteca = opcionsBiblioteca.find((o) => o.id === id);
            if (!deBiblioteca) return [id, opcio];
            return [
              id,
              {
                ...opcio,
                impactesPerfil: opcio.impactesPerfil ?? deBiblioteca.impactes,
                consequencia: opcio.consequencia ?? deBiblioteca.consequencia,
              },
            ];
          }),
        ),
      };
    }),
  };
}

/** Situacions que es poden jugar (les que tenen fitxa a l'arbre) i l'arbre, validats contra la biblioteca. */
async function loadScenarios(
  contentDir: string,
  profileIds: readonly string[],
): Promise<{ situacions: Scenario[]; arbre: Arbre; actuacions: Actuacio[]; triggers: Trigger[] }> {
  const libraryFile = path.join(contentDir, LIBRARY_FILE);
  const arbreFile = path.join(contentDir, ARBRE_FILE);
  const actuacionsFile = path.join(contentDir, ACTUACIONS_FILE);
  const triggersFile = path.join(contentDir, TRIGGERS_FILE);
  const [library, arbre, { actuacions }, { triggers }] = await Promise.all([
    parseFile(libraryFile, librarySchema),
    parseFile(arbreFile, arbreSchema),
    parseFile(actuacionsFile, actuacionsSchema),
    parseFile(triggersFile, triggerFileSchema),
  ]);
  const triggerSituations = triggers.map((trigger) => trigger.situacio);
  const allSituations = [...library, ...triggerSituations];
  const libraryErrors = libraryProblems(library, profileIds);
  if (libraryErrors.length > 0) throw new ContentError(libraryFile, libraryErrors.join("\n"));
  const triggerLibraryErrors = libraryProblems(triggerSituations, profileIds);
  if (triggerLibraryErrors.length > 0) {
    throw new ContentError(triggersFile, triggerLibraryErrors.join("\n"));
  }
  const triggerErrors = triggerProblems(triggers, library, arbre);
  if (triggerErrors.length > 0) throw new ContentError(triggersFile, triggerErrors.join("\n"));
  const arbreErrors = arbreProblems(arbre, allSituations);
  if (arbreErrors.length > 0) throw new ContentError(arbreFile, arbreErrors.join("\n"));
  const senseActuacio = etiquetesSenseActuacio(arbre, actuacions);
  if (senseActuacio.length > 0) {
    throw new ContentError(actuacionsFile, `hi falten etiquetes de l'arbre: ${senseActuacio.join(", ")}`);
  }

  const byId = new Map(allSituations.map((s) => [s.id, s]));
  return {
    situacions: arbre.situacions.map((s) => toScenario(byId.get(s.situacio)!)),
    arbre: ambDadesDeBiblioteca(arbre, byId),
    actuacions,
    triggers,
  };
}

export interface LoadedGame {
  /** El que es pot enviar a l'app (`/api/game`). */
  content: GameContent;
  /** Impactes, regles i diferits: només per al backend, perquè el jugador no vegi l'efecte abans de triar. */
  arbre: Arbre;
  /** Etiquetes que pot posar la IA a una proposta del jugador. */
  actuacions: Actuacio[];
  /** Situacions opcionals que s'activen amb condicions de l'estat de la partida. */
  triggers: Trigger[];
}

/** Llegeix i valida tot el contingut del joc. Falla de seguida si alguna cosa no quadra. */
export async function loadGame(contentDir: string): Promise<LoadedGame> {
  const [perfils, indicadors] = await Promise.all([
    parseFile(path.join(contentDir, "profiles.json"), profilesSchema),
    parseFile(path.join(contentDir, "indicators.json"), indicatorsSchema),
  ]);
  const { situacions, arbre, actuacions, triggers } = await loadScenarios(
    contentDir,
    perfils.map((p) => p.id),
  );
  return { content: { perfils, indicadors, situacions }, arbre, actuacions, triggers };
}

/** Només el contingut públic. */
export async function loadContent(contentDir: string): Promise<GameContent> {
  return (await loadGame(contentDir)).content;
}

/** Lloc del prompt on van les fitxes dels perfils (les omple `buildSystemPrompt`). */
export const PROFILES_PLACEHOLDER = "{{PERFILS}}";

async function readPrompt(contentDir: string, name: string): Promise<{ file: string; text: string }> {
  const file = path.join(contentDir, "prompts", name);
  try {
    return { file, text: await readFile(file, "utf8") };
  } catch (error) {
    throw new ContentError(file, `no s'ha pogut llegir (${(error as Error).message})`);
  }
}

/** Llegeix `prompts/reaccions.md` i comprova que té el lloc per a les fitxes dels perfils. */
export async function loadReactionsPrompt(contentDir: string): Promise<string> {
  const { file, text } = await readPrompt(contentDir, "reaccions.md");
  if (text.split(PROFILES_PLACEHOLDER).length !== 2) {
    throw new ContentError(file, `ha de contenir ${PROFILES_PLACEHOLDER} exactament una vegada`);
  }
  return text;
}

/** Llegeix `prompts/proposta.md` i comprova que té el lloc per als perfils i per a les actuacions. */
export async function loadPropostaPrompt(contentDir: string): Promise<string> {
  const { file, text } = await readPrompt(contentDir, "proposta.md");
  for (const placeholder of [PROFILES_PLACEHOLDER, ACTUACIONS_PLACEHOLDER]) {
    if (text.split(placeholder).length !== 2) {
      throw new ContentError(file, `ha de contenir ${placeholder} exactament una vegada`);
    }
  }
  return text;
}

/** Lloc del prompt de proposta on va la llista tancada d'actuacions. */
export const ACTUACIONS_PLACEHOLDER = "{{ACTUACIONS}}";

/** Llegeix `prompts/simulador.md` (s'afegeix al de la proposta) i comprova el lloc per a les categories. */
export async function loadSimuladorPrompt(contentDir: string): Promise<string> {
  const { file, text } = await readPrompt(contentDir, "simulador.md");
  if (text.split("{{CATEGORIES}}").length !== 2) {
    throw new ContentError(file, "ha de contenir {{CATEGORIES}} exactament una vegada");
  }
  return text;
}

/** Llegeix `prompts/introduccio.md` (introducció de les conseqüències diferides). */
export async function loadIntroPrompt(contentDir: string): Promise<string> {
  const { file, text } = await readPrompt(contentDir, "introduccio.md");
  if (!text.trim()) throw new ContentError(file, "és buit");
  return text;
}

export async function loadMediadorPrompt(contentDir: string): Promise<string> {
  const { file, text } = await readPrompt(contentDir, "mediador.md");
  if (!text.trim()) throw new ContentError(file, "és buit");
  return text;
}

export async function loadVeiPrompt(contentDir: string): Promise<string> {
  const { file, text } = await readPrompt(contentDir, "veiPersonalitzat.md");
  if (!text.trim()) throw new ContentError(file, "és buit");
  return text;
}
