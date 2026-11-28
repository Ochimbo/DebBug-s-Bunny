import { z } from "zod";

/** Indicadors que la IA pot moure amb els seus impactes. */
export const IMPACT_INDICATOR_IDS = [
  "descans",
  "accessibilitat",
  "economia",
  "vidaSocial",
  "espaiCuidat",
] as const;
export type ImpactIndicatorId = (typeof IMPACT_INDICATOR_IDS)[number];

/** Tots els indicadors; la convivència la calcula el codi. */
export const INDICATOR_IDS = [...IMPACT_INDICATOR_IDS, "convivencia"] as const;

export const MIN_WEIGHT = 0;
export const MAX_WEIGHT = 3;
const MIN_INDICATOR_VALUE = 0;
const MAX_INDICATOR_VALUE = 100;
const MAX_AGE = 120;

const slug = z.string().regex(/^[a-z0-9-]+$/, "ha de ser en minúscules, números i guions");
/** Els ids de perfil fan de clau als JSON de la IA i dels pesos (p. ex. «mobilitatReduida»). */
const identifier = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*$/, "ha de ser un identificador en camelCase, com «mobilitatReduida»");
const text = z.string().trim().min(1);
const weight = z.number().min(MIN_WEIGHT).max(MAX_WEIGHT);

/** Un camp per indicador d'impacte, perquè afegir-ne un sigui canviar només la llista de dalt. */
function perImpactIndicator<T extends z.ZodType>(schema: T): Record<ImpactIndicatorId, T> {
  return Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, schema])) as Record<
    ImpactIndicatorId,
    T
  >;
}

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
    id: identifier,
    rol: text,
    nom: text,
    edat: z.number().int().min(0).max(MAX_AGE),
    emoji: text,
    descripcio: text,
    necessitats: z.array(text).min(1),
    molesties: z.array(text).min(1),
    horaris: text,
    toDeVeu: text,
    pesos: z.object(perImpactIndicator(weight)).strict(),
    /** Què diu el personatge quan la IA no respon (resposta de reserva). */
    reaccioReserva: text,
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

/** Opció d'una situació. Més endavant hi haurà impactes de referència i reaccions de reserva. */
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
export type Weights = Profile["pesos"];
export type Indicator = z.infer<typeof indicatorSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;

export interface GameContent {
  perfils: Profile[];
  indicadors: Indicator[];
  situacions: Scenario[];
}
