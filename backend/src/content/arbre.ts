/**
 * Esquema de `content/arbre.json`: impactes de cada opció segons el context, conseqüències
 * diferides i el mandat. Les condicions són objectes JSON que es validen aquí i s'avaluen a
 * `engine/arbre.ts`; mai no s'executen com a codi.
 */
import { z } from "zod";
import type { LibrarySituation } from "./library.js";
import { IMPACT_INDICATOR_IDS, INDICATOR_IDS, type ImpactIndicatorId, type IndicatorId } from "./schemas.js";

export const ARBRE_FILE = "arbre.json";
export const ACTUACIONS_FILE = "actuacions.json";

export type Condicio =
  | { indicador: IndicatorId; menorQue: number }
  | { indicador: IndicatorId; majorQue: number }
  | { historialInclou: string }
  | { situacioPrevia: number }
  | { totes: Condicio[] }
  | { alguna: Condicio[] };

const text = z.string().trim().min(1);
const situacioId = z.number().int().positive();
const impact = z.number().int().min(-2).max(2);

export const condicioSchema: z.ZodType<Condicio> = z.lazy(() =>
  z.union([
    z.strictObject({ indicador: z.enum(INDICATOR_IDS), menorQue: z.number() }),
    z.strictObject({ indicador: z.enum(INDICATOR_IDS), majorQue: z.number() }),
    z.strictObject({ historialInclou: text }),
    z.strictObject({ situacioPrevia: situacioId }),
    z.strictObject({ totes: z.array(condicioSchema).min(1) }),
    z.strictObject({ alguna: z.array(condicioSchema).min(1) }),
  ]),
);

/** Impactes base d'una opció: els fa servir l'arbre i també les propostes de la IA. */
export const impactesBaseSchema = z.strictObject(
  Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, impact])) as Record<
    ImpactIndicatorId,
    typeof impact
  >,
);

const ajustosSchema = z
  .strictObject(
    Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, impact.optional()])) as Record<
      ImpactIndicatorId,
      z.ZodOptional<typeof impact>
    >,
  )
  .refine((ajustos) => Object.values(ajustos).some((v) => v !== undefined), {
    message: "ha d'ajustar almenys un indicador",
  });

const reglaSchema = z.strictObject({ si: condicioSchema, aplica: ajustosSchema, per: text });

const diferitSchema = z.strictObject({
  /** Quants torns després de la decisió arriba la situació. */
  despres: z.number().int().min(1),
  situacio: situacioId,
  /** Si hi és, s'avalua quan toca; si no es compleix, el diferit es descarta. */
  si: condicioSchema.optional(),
  per: text,
});

const opcioSchema = z.strictObject({
  etiquetes: z.array(text).default([]),
  impactesBase: impactesBaseSchema,
  regles: z.array(reglaSchema).default([]),
  diferits: z.array(diferitSchema).default([]),
  /**
   * Impacte directe de la mesura sobre cada perfil (−2…+2). No s'escriu a `arbre.json`: el backend
   * el copia de la biblioteca en carregar-la (`impactes` de cada opció).
   */
  impactesPerfil: z.record(z.string(), impact).optional(),
  /** Conseqüència escrita de la biblioteca, per a la resposta de reserva. També es copia en carregar. */
  consequencia: text.optional(),
});

const situacioArbreSchema = z.strictObject({
  situacio: situacioId,
  /** Claus: els ids d'opció de la biblioteca («A», «B», «C»). */
  opcions: z.record(z.string(), opcioSchema),
});

const mandatSchema = z.strictObject({
  torns: z.number().int().min(1),
  /** `true`: les situacions surten a l'atzar d'entre `situacions`. `false`: en aquest ordre. */
  aleatori: z.boolean(),
  situacions: z.array(situacioId).min(1),
});

export const arbreSchema = z.strictObject({
  mandat: mandatSchema,
  situacions: z.array(situacioArbreSchema).min(1),
});

export type Arbre = z.infer<typeof arbreSchema>;

/** Llista tancada d'actuacions: les úniques etiquetes que pot posar la IA a una proposta. */
export const actuacionsSchema = z.strictObject({
  actuacions: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z0-9-]+$/, "ha de ser en minúscules, números i guions"),
        descripcio: text,
        situacions: z.array(situacioId),
      }),
    )
    .min(1),
});
export type Actuacio = z.infer<typeof actuacionsSchema>["actuacions"][number];

/** Etiquetes de l'arbre que no són a la llista d'actuacions. */
export function etiquetesSenseActuacio(arbre: Arbre, actuacions: readonly Actuacio[]): string[] {
  const conegudes = new Set(actuacions.map((a) => a.id));
  const etiquetes = arbre.situacions.flatMap((s) => Object.values(s.opcions).flatMap((o) => o.etiquetes));
  return [...new Set(etiquetes)].filter((e) => !conegudes.has(e)).sort();
}
export type SituacioArbre = Arbre["situacions"][number];
export type OpcioArbre = SituacioArbre["opcions"][string];
export type Regla = OpcioArbre["regles"][number];
export type Diferit = OpcioArbre["diferits"][number];
export type Mandat = Arbre["mandat"];

/** Les condicions simples que hi ha dins d'una condició composta. */
function* condicionsSimples(condicio: Condicio): Generator<Condicio> {
  if ("totes" in condicio) for (const c of condicio.totes) yield* condicionsSimples(c);
  else if ("alguna" in condicio) for (const c of condicio.alguna) yield* condicionsSimples(c);
  else yield condicio;
}

/** Errors de coherència entre l'arbre i la biblioteca. Si en retorna algun, el backend no arrenca. */
export function arbreProblems(arbre: Arbre, library: readonly LibrarySituation[]): string[] {
  const problems: string[] = [];
  const byId = new Map(library.map((s) => [s.id, s]));
  const inArbre = new Set<number>();
  const etiquetes = new Set(
    arbre.situacions.flatMap((s) => Object.values(s.opcions).flatMap((o) => o.etiquetes)),
  );

  for (const situacio of arbre.situacions) {
    const where = `situació ${situacio.situacio}`;
    if (inArbre.has(situacio.situacio)) problems.push(`${where}: surt dues vegades a l'arbre`);
    inArbre.add(situacio.situacio);

    const fromLibrary = byId.get(situacio.situacio);
    if (!fromLibrary) {
      problems.push(`${where}: no existeix a la biblioteca`);
      continue;
    }
    const expected = fromLibrary.opcions.map((o) => o.id).sort().join(",");
    const actual = Object.keys(situacio.opcions).sort().join(",");
    if (expected !== actual) {
      problems.push(`${where}: les opcions han de ser ${expected} (hi ha ${actual || "cap"})`);
    }
  }

  const checkCondicio = (condicio: Condicio, where: string) => {
    for (const c of condicionsSimples(condicio)) {
      if ("historialInclou" in c && !etiquetes.has(c.historialInclou)) {
        problems.push(`${where}: cap opció no té l'etiqueta «${c.historialInclou}»`);
      }
      if ("situacioPrevia" in c && !inArbre.has(c.situacioPrevia)) {
        problems.push(`${where}: la situació ${c.situacioPrevia} no és a l'arbre`);
      }
    }
  };

  for (const situacio of arbre.situacions) {
    for (const [opcioId, opcio] of Object.entries(situacio.opcions)) {
      const where = `situació ${situacio.situacio}, opció ${opcioId}`;
      opcio.regles.forEach((regla, i) => checkCondicio(regla.si, `${where}, regla ${i + 1}`));
      opcio.diferits.forEach((diferit, i) => {
        if (!inArbre.has(diferit.situacio)) {
          problems.push(`${where}, diferit ${i + 1}: la situació ${diferit.situacio} no és a l'arbre`);
        }
        if (diferit.situacio === situacio.situacio) {
          problems.push(`${where}, diferit ${i + 1}: no pot tornar a la mateixa situació`);
        }
        if (diferit.si) checkCondicio(diferit.si, `${where}, diferit ${i + 1}`);
      });
    }
  }

  const { mandat } = arbre;
  for (const id of mandat.situacions) {
    if (!inArbre.has(id)) problems.push(`mandat: la situació ${id} no és a l'arbre`);
  }
  if (new Set(mandat.situacions).size !== mandat.situacions.length) {
    problems.push("mandat: hi ha situacions repetides");
  }
  if (mandat.torns > mandat.situacions.length) {
    problems.push(`mandat: hi ha ${mandat.torns} torns però només ${mandat.situacions.length} situacions`);
  }
  return problems;
}
