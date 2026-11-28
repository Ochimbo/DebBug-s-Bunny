import { z } from "zod";
import type { Arbre, Condicio } from "./arbre.js";
import { condicioSchema } from "./arbre.js";
import { librarySituationSchema, type LibrarySituation } from "./library.js";

export const TRIGGERS_FILE = "situacions_triggers.json";

const text = z.string().trim().min(1);

export const triggerSchema = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/, "ha de ser en minúscules, números i guions"),
  si: condicioSchema,
  per: text,
  situacio: librarySituationSchema,
});

export const triggerFileSchema = z.strictObject({
  triggers: z.array(triggerSchema),
});

export type Trigger = z.infer<typeof triggerSchema>;

export interface TriggerRule {
  si: Condicio;
  per: string;
  situacio: number;
}

export function triggerProblems(
  triggers: readonly Trigger[],
  library: readonly LibrarySituation[],
  arbre: Arbre,
): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const situationIds = new Set<number>();
  const libraryIds = new Set(library.map((s) => s.id));
  const arbreIds = new Set(arbre.situacions.map((s) => s.situacio));
  const randomPoolIds = new Set(arbre.mandat.situacions);
  const etiquetes = new Set(
    arbre.situacions.flatMap((s) => Object.values(s.opcions).flatMap((o) => o.etiquetes)),
  );
  const checkCondition = (condition: Trigger["si"], where: string): void => {
    if ("totes" in condition) {
      condition.totes.forEach((child) => checkCondition(child, where));
    } else if ("alguna" in condition) {
      condition.alguna.forEach((child) => checkCondition(child, where));
    } else if ("historialInclou" in condition && !etiquetes.has(condition.historialInclou)) {
      problems.push(`${where}: cap opció no té l'etiqueta «${condition.historialInclou}»`);
    } else if ("situacioPrevia" in condition && !arbreIds.has(condition.situacioPrevia)) {
      problems.push(`${where}: la situació ${condition.situacioPrevia} no és a l'arbre`);
    }
  };

  for (const trigger of triggers) {
    if (ids.has(trigger.id)) problems.push(`trigger «${trigger.id}»: id repetit`);
    ids.add(trigger.id);

    const situationId = trigger.situacio.id;
    if (situationIds.has(situationId)) {
      problems.push(`trigger «${trigger.id}»: situació ${situationId} repetida`);
    }
    situationIds.add(situationId);

    if (libraryIds.has(situationId)) {
      problems.push(`trigger «${trigger.id}»: situació ${situationId} ja existeix a la biblioteca`);
    }
    if (!arbreIds.has(situationId)) {
      problems.push(`trigger «${trigger.id}»: la situació ${situationId} no és a l'arbre`);
    }
    if (randomPoolIds.has(situationId)) {
      problems.push(`trigger «${trigger.id}»: la situació ${situationId} no pot ser al mandat aleatori`);
    }
    checkCondition(trigger.si, `trigger «${trigger.id}»`);
  }

  return problems;
}
