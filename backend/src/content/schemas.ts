import { z } from "zod";

/** Indicadors que la IA pot moure amb els seus impactes. */
export const IMPACT_INDICATOR_IDS = ["descans", "accessibilitat", "economia"] as const;
/** Tots els indicadors; la convivència la calcula el codi. */
export const INDICATOR_IDS = [...IMPACT_INDICATOR_IDS, "convivencia"] as const;

export const MIN_WEIGHT = -2;
export const MAX_WEIGHT = 2;
const MIN_INDICATOR_VALUE = 0;
const MAX_INDICATOR_VALUE = 100;

const slug = z.string().regex(/^[a-z0-9-]+$/, "ha de ser en minúscules, números i guions");
const text = z.string().trim().min(1);
const weight = z.number().min(MIN_WEIGHT).max(MAX_WEIGHT);

function uniqueIds<T extends { id: string }>(items: T[], ctx: z.RefinementCtx): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) {
      ctx.addIssue({ code: "custom", message: `id repetit: «${item.id}»` });
    }
    seen.add(item.id);
  }
}

export const profileSchema = z
  .object({
    id: slug,
    nom: text,
    emoji: text,
    descripcio: text,
    necessitats: z.array(text).min(1),
    molesties: z.array(text).min(1),
    horaris: text,
    toDeVeu: text,
    pesos: z
      .object({ descans: weight, accessibilitat: weight, economia: weight })
      .strict(),
  })
  .strict();

export const profilesSchema = z.array(profileSchema).min(3).superRefine(uniqueIds);

export const indicatorSchema = z
  .object({
    id: z.enum(INDICATOR_IDS),
    nom: text,
    emoji: text,
    descripcio: text,
    valorInicial: z.number().int().min(MIN_INDICATOR_VALUE).max(MAX_INDICATOR_VALUE),
    origen: z.enum(["impactes", "calculat"]),
  })
  .strict();

export const indicatorsSchema = z
  .array(indicatorSchema)
  .superRefine(uniqueIds)
  .superRefine((items, ctx) => {
    const present = new Set(items.map((i) => i.id));
    for (const id of INDICATOR_IDS) {
      if (!present.has(id)) {
        ctx.addIssue({ code: "custom", message: `falta l'indicador «${id}»` });
      }
    }
  });

/** Opció d'una situació. La fase 1 hi afegeix impactes de referència i reaccions de reserva. */
export const optionSchema = z.object({ id: slug, text }).strict();

export const scenarioSchema = z
  .object({
    id: slug,
    titol: text,
    context: text,
    opcions: z.array(optionSchema).superRefine(uniqueIds),
  })
  .strict();

export type Profile = z.infer<typeof profileSchema>;
export type Indicator = z.infer<typeof indicatorSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;

export interface GameContent {
  perfils: Profile[];
  indicadors: Indicator[];
  situacions: Scenario[];
}
