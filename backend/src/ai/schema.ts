import { z } from "zod";
import { IMPACT_INDICATOR_IDS, type ImpactIndicatorId } from "../content/schemas.js";
import type { Impacts } from "../engine/index.js";

export interface AiReaction {
  perfil: string;
  opinio: string;
  /** −1, 0 o +1: matís de la IA sobre la satisfacció calculada pel codi. */
  ajust: number;
  motiu: string;
}

/** El que ha de retornar la IA per a cada decisió. */
export interface AiOutput {
  /** Com ha entès la resposta. */
  interpretacio: string;
  /** `false` si la resposta és ofensiva o fora de tema. */
  valida: boolean;
  /** Què passa a la plaça, en 1 o 2 frases. */
  consequencia: string;
  /** Enters de −2 a +2. */
  impactes: Impacts;
  reaccions: AiReaction[];
}

/** Límits de llargada perquè una resposta desbocada compti com a invàlida. */
const MAX_LENGTH = { interpretacio: 400, consequencia: 500, opinio: 400, motiu: 300 } as const;

const text = (max: number) => z.string().trim().min(1).max(max);
const impact = z.number().int().min(-2).max(2);

const impactsSchema = z.object(
  Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, impact])) as Record<
    ImpactIndicatorId,
    typeof impact
  >,
);

/** Esquema de la sortida de la IA. Exigeix exactament una reacció per perfil. */
export function createAiOutputSchema(profileIds: readonly string[]): z.ZodType<AiOutput> {
  const reaction = z.object({
    perfil: z.enum(profileIds as [string, ...string[]]),
    opinio: text(MAX_LENGTH.opinio),
    ajust: z.number().int().min(-1).max(1),
    motiu: text(MAX_LENGTH.motiu),
  });

  return z
    .object({
      interpretacio: text(MAX_LENGTH.interpretacio),
      valida: z.boolean(),
      consequencia: text(MAX_LENGTH.consequencia),
      impactes: impactsSchema,
      reaccions: z.array(reaction),
    })
    .superRefine((output, ctx) => {
      for (const id of profileIds) {
        const count = output.reaccions.filter((r) => r.perfil === id).length;
        if (count !== 1) {
          ctx.addIssue({
            code: "custom",
            path: ["reaccions"],
            message:
              count === 0
                ? `falta la reacció del perfil «${id}»`
                : `el perfil «${id}» hi surt ${count} vegades`,
          });
        }
      }
    });
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const CODE_FENCE = /```(?:json)?\s*([\s\S]*?)```/i;

/** Treu l'objecte JSON del text de la IA, encara que vingui dins d'un bloc de codi o amb text al voltant. */
export function extractJson(raw: string): Parsed<unknown> {
  const trimmed = raw.trim();
  const candidates = [trimmed];
  const fenced = CODE_FENCE.exec(trimmed)?.[1];
  if (fenced) candidates.push(fenced.trim());
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) candidates.push(trimmed.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      return { ok: true, value: JSON.parse(candidate) };
    } catch {
      // Provem el candidat següent; si cap no funciona, ho diem a sota.
    }
  }
  return { ok: false, error: "La resposta no conté cap objecte JSON vàlid." };
}

/** Llegeix i valida la resposta de la IA. L'error va en català perquè es reenvia a la IA al reintent. */
export function parseAiOutput(raw: string, schema: z.ZodType<AiOutput>): Parsed<AiOutput> {
  const json = extractJson(raw);
  if (!json.ok) return json;
  const result = schema.safeParse(json.value);
  return result.success
    ? { ok: true, value: result.data }
    : { ok: false, error: z.prettifyError(result.error) };
}
