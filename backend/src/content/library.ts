/**
 * Biblioteca de situacions (`content/hackeps_50_situacions.json`).
 *
 * La biblioteca té un format propi; aquí es valida tal com és i es converteix al format de
 * `Scenario` que fa servir el joc, sense haver de modificar el fitxer.
 */
import { z } from "zod";
import type { Scenario } from "./schemas.js";

export const LIBRARY_FILE = "hackeps_50_situacions.json";

const text = z.string().trim().min(1);

const libraryOptionSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9]+$/, "ha de ser una lletra o un número (A, B, C…)"),
  accio: text,
  /**
   * Impacte directe de la mesura sobre cada perfil (−2…+2). El motor en fa servir la part relativa
   * (respecte de la mitjana de l'opció) per diferenciar els perfils: `engine/index.ts`.
   */
  impactes: z.record(z.string(), z.number().int().min(-2).max(2)),
  /** Conseqüència escrita a mà. La mostra la resposta de reserva quan la IA no respon. */
  consequencia: text,
});

export const librarySituationSchema = z.object({
  id: z.number().int().positive(),
  categoria: text,
  titol: text,
  situacio: text,
  perfils: z.array(z.object({ id: z.string(), nom: z.string() })),
  opcions: z.array(libraryOptionSchema).min(1),
});

export const librarySchema = z.array(librarySituationSchema).min(1);
export type LibrarySituation = z.infer<typeof librarySituationSchema>;

export const scenarioIdFor = (libraryId: number): string => `situacio-${libraryId}`;

/** Id de la biblioteca a partir de l'id de situació del joc («situacio-2» → 2). */
export function libraryIdFor(scenarioId: string): number | undefined {
  const match = /^situacio-(\d+)$/.exec(scenarioId);
  return match ? Number(match[1]) : undefined;
}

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
