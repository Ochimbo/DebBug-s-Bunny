/**
 * Biblioteca de situacions (`content/hackeps_50_situacions.json`) i selecció de la partida
 * (`content/partida.json`).
 *
 * La biblioteca té un format propi; aquí es valida tal com és i es converteix al format de
 * `Scenario` que fa servir el joc, sense haver de modificar el fitxer.
 */
import { z } from "zod";
import type { Scenario } from "./schemas.js";

export const LIBRARY_FILE = "hackeps_50_situacions.json";
export const GAME_FILE = "partida.json";

const text = z.string().trim().min(1);

const libraryOptionSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9]+$/, "ha de ser una lletra o un número (A, B, C…)"),
  accio: text,
  /** Impacte de referència per perfil (−2…+2). Encara no el fa servir el joc. */
  impactes: z.record(z.string(), z.number().int().min(-2).max(2)),
  /** Conseqüència escrita a mà. Encara no la fa servir el joc. */
  consequencia: text,
});

const librarySituationSchema = z.object({
  id: z.number().int().positive(),
  categoria: text,
  titol: text,
  situacio: text,
  perfils: z.array(z.object({ id: z.string(), nom: z.string() })),
  opcions: z.array(libraryOptionSchema).min(1),
});

export const librarySchema = z.array(librarySituationSchema).min(1);
export type LibrarySituation = z.infer<typeof librarySituationSchema>;

export const gameSelectionSchema = z
  .object({
    /** Ids de la biblioteca, en l'ordre en què es juguen. */
    situacions: z.array(z.number().int().positive()).min(1),
  })
  .strict();
export type GameSelection = z.infer<typeof gameSelectionSchema>;

export const scenarioIdFor = (libraryId: number): string => `situacio-${libraryId}`;

/** Problemes de coherència entre la biblioteca i els perfils (ids de `profiles.json`, sense repetits). */
export function libraryProblems(
  library: readonly LibrarySituation[],
  profileIds: readonly string[],
): string[] {
  const known = new Set(profileIds);
  const problems: string[] = [];
  const seen = new Set<number>();
  for (const situation of library) {
    if (seen.has(situation.id)) problems.push(`situació ${situation.id}: id repetit`);
    seen.add(situation.id);

    const optionIds = situation.opcions.map((o) => o.id.toLowerCase());
    if (new Set(optionIds).size !== optionIds.length) {
      problems.push(`situació ${situation.id}: hi ha opcions amb el mateix id`);
    }
    const referenced = [
      ...situation.perfils.map((p) => p.id),
      ...situation.opcions.flatMap((o) => Object.keys(o.impactes)),
    ];
    for (const id of new Set(referenced)) {
      if (!known.has(id)) {
        problems.push(`situació ${situation.id}: perfil desconegut «${id}»`);
      }
    }
  }
  return problems;
}

export function toScenario(situation: LibrarySituation): Scenario {
  return {
    id: scenarioIdFor(situation.id),
    categoria: situation.categoria,
    titol: situation.titol,
    context: situation.situacio,
    opcions: situation.opcions.map((o) => ({ id: o.id.toLowerCase(), text: o.accio })),
  };
}

/** Situacions de la partida, en l'ordre de `partida.json`. Falla si en falta o se'n repeteix alguna. */
export function selectScenarios(
  library: readonly LibrarySituation[],
  selection: GameSelection,
): Scenario[] {
  const byId = new Map(library.map((s) => [s.id, s]));
  const missing = selection.situacions.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    throw new Error(`no existeixen a la biblioteca: ${missing.join(", ")}`);
  }
  if (new Set(selection.situacions).size !== selection.situacions.length) {
    throw new Error("hi ha situacions repetides");
  }
  return selection.situacions.map((id) => toScenario(byId.get(id)!));
}
