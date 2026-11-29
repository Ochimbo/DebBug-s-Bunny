/**
 * Arbre de decisions: impactes segons el context, conseqüències diferides i contrafactuals.
 *
 * Tot són funcions pures. La partida es descriu només amb `{ llavor, historial }` i es reconstrueix
 * jugant l'historial des del principi: la mateixa funció serveix per jugar i per calcular què hauria
 * passat amb una altra decisió.
 */
import type { Arbre, Condicio, OpcioArbre, Regla, SituacioArbre } from "../content/arbre.js";
import type { TriggerRule } from "../content/triggers.js";
import {
  IMPACT_INDICATOR_IDS,
  type ImpactIndicatorId,
  type Indicator,
  type IndicatorId,
  type Profile,
} from "../content/schemas.js";
import { MAX_IMPACT } from "./constants.js";
import {
  computeConvivencia,
  initialState,
  resolveTurn,
  type GameState,
  type Impacts,
  type TurnResult,
} from "./index.js";

export class ArbreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArbreError";
  }
}

/** El que saben les condicions: l'estat d'abans de la decisió i què s'ha fet fins ara. */
export interface Context {
  indicadors: Readonly<Record<IndicatorId, number>>;
  etiquetes: ReadonlySet<string>;
  /** Situacions de la biblioteca ja jugades, en ordre. */
  jugades: readonly number[];
}

export interface Jugada {
  situacio: number;
  opcio: string;
  /** Ajust de la IA (−1…+1) per perfil; buit si la resposta va ser de reserva. */
  ajustos: Readonly<Record<string, number>>;
  /** Opció generada per la IA a partir de la proposta del jugador (opció «P»). */
  proposta?: OpcioArbre;
}

export interface Partida {
  llavor: number;
  historial: Jugada[];
}

export interface OrigenDiferit {
  torn: number;
  situacio: number;
  opcio: string;
}

export interface ArribadaDiferida {
  per: string;
  origen: OrigenDiferit;
}

export interface Pendent extends ArribadaDiferida {
  torn: number;
  situacio: number;
  /** Els triggers poden allargar el mandat si s'activen a l'últim torn ordinari. */
  trigger?: boolean;
  si?: Condicio;
}

export interface TornJugat {
  torn: number;
  situacio: number;
  /** `null` si la decisió s'ha aproximat amb la mitjana de les opcions (només en contrafactuals). */
  opcio: string | null;
  diferit?: ArribadaDiferida;
  impactes: Impacts;
  /** Regles de context que s'han activat. */
  regles: Regla[];
  resultat: TurnResult;
  aproximacio?: string;
}

export interface Seguent {
  torn: number;
  situacio: number;
  diferit?: ArribadaDiferida;
}

export interface Simulacio {
  torns: TornJugat[];
  estat: GameState;
  /** Convivència al final de l'últim torn jugat. */
  convivencia: number;
  pendents: Pendent[];
  /** Situació que toca ara, o `null` si el mandat s'ha acabat. */
  seguent: Seguent | null;
}

export type Eleccio =
  | {
      tipus: "opcio";
      opcio: string;
      ajustos: Readonly<Record<string, number>>;
      /** Si hi és, es juga aquesta opció en lloc de la de l'arbre (la proposta del jugador). */
      opcioArbre?: OpcioArbre;
    }
  | { tipus: "mitjana"; motiu: string }
  | { tipus: "atura" };

export interface Base {
  arbre: Arbre;
  perfils: readonly Profile[];
  indicadors: readonly Indicator[];
  triggers?: readonly TriggerRule[];
}

// --- Condicions i regles ---------------------------------------------------------------

export function compleix(condicio: Condicio, ctx: Context): boolean {
  if ("totes" in condicio) return condicio.totes.every((c) => compleix(c, ctx));
  if ("alguna" in condicio) return condicio.alguna.some((c) => compleix(c, ctx));
  if ("historialInclou" in condicio) return ctx.etiquetes.has(condicio.historialInclou);
  if ("situacioPrevia" in condicio) return ctx.jugades.includes(condicio.situacioPrevia);
  const valor = ctx.indicadors[condicio.indicador];
  return "menorQue" in condicio ? valor < condicio.menorQue : valor > condicio.majorQue;
}

const clampImpact = (n: number): number => Math.max(-MAX_IMPACT, Math.min(MAX_IMPACT, n));

function perIndicador(value: (id: ImpactIndicatorId) => number): Impacts {
  return Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => [id, value(id)])) as Impacts;
}

/** Impactes d'una opció en aquest context: base + regles que es compleixen, limitat a −2…+2. */
export function impactesOpcio(opcio: OpcioArbre, ctx: Context): { impactes: Impacts; regles: Regla[] } {
  const regles = opcio.regles.filter((r) => compleix(r.si, ctx));
  const impactes = perIndicador((id) =>
    clampImpact(regles.reduce((sum, r) => sum + (r.aplica[id] ?? 0), opcio.impactesBase[id])),
  );
  return { impactes, regles };
}

// --- Selecció de la situació de cada torn --------------------------------------------------

/** Nombre pseudoaleatori [0, 1) a partir de la llavor i el torn (mulberry32): sempre el mateix. */
function aleatori(llavor: number, torn: number): number {
  let t = (llavor + Math.imul(torn, 0x6d2b79f5)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

interface Cursa {
  estat: GameState;
  etiquetes: Set<string>;
  jugades: number[];
  pendents: Pendent[];
  torns: TornJugat[];
}

function contextDe(cursa: Cursa): Context {
  return {
    indicadors: {
      ...cursa.estat.indicadors,
      convivencia: computeConvivencia(Object.values(cursa.estat.satisfaccio)).valor,
    },
    etiquetes: cursa.etiquetes,
    jugades: cursa.jugades,
  };
}

/**
 * Quina situació toca al torn `torn`. Primer, els diferits que hi toquen, per ordre:
 * es descarten si ja s'ha jugat la situació o si la condició no es compleix; si n'hi ha més d'un
 * de vàlid, els altres passen al torn següent. Si no n'hi ha cap, la següent del mandat (en ordre
 * o a l'atzar), sense repetir ni agafar-ne cap que estigui a la cua.
 */
function triaSituacio(
  base: Base,
  llavor: number,
  cursa: Cursa,
  torn: number,
): { seguent: Seguent | null; pendents: Pendent[] } {
  const ctx = contextDe(cursa);
  const pendents: Pendent[] = [];
  let triat: Pendent | undefined;
  for (const p of cursa.pendents) {
    if (p.torn !== torn) {
      pendents.push(p);
    } else if (cursa.jugades.includes(p.situacio)) {
      // Es descarta: la situació ja s'ha jugat.
    } else if (triat) {
      pendents.push({ ...p, torn: torn + 1 });
    } else if (!p.si || compleix(p.si, ctx)) {
      triat = p;
    }
  }
  if (triat) {
    return {
      seguent: { torn, situacio: triat.situacio, diferit: { per: triat.per, origen: triat.origen } },
      pendents,
    };
  }

  const reservades = new Set(pendents.map((p) => p.situacio));
  const candidates = base.arbre.mandat.situacions.filter(
    (s) => !cursa.jugades.includes(s) && !reservades.has(s),
  );
  if (candidates.length === 0) return { seguent: null, pendents };
  const index = base.arbre.mandat.aleatori ? Math.floor(aleatori(llavor, torn) * candidates.length) : 0;
  return { seguent: { torn, situacio: candidates[index]! }, pendents };
}

function situacioArbre(base: Base, situacio: number): SituacioArbre {
  const found = base.arbre.situacions.find((s) => s.situacio === situacio);
  if (!found) throw new ArbreError(`La situació ${situacio} no és a l'arbre.`);
  return found;
}

/** Mitjana per perfil de l'impacte directe de les opcions que en tenen (per als torns aproximats). */
function mitjanaImpactesPerfil(opcions: readonly OpcioArbre[]): Record<string, number> | undefined {
  const amb = opcions.map((o) => o.impactesPerfil).filter((i): i is Record<string, number> => i !== undefined);
  if (amb.length === 0) return undefined;
  const perfils = [...new Set(amb.flatMap((i) => Object.keys(i)))];
  return Object.fromEntries(
    perfils.map((p) => {
      const valors = amb.map((i) => i[p]).filter((v): v is number => typeof v === "number");
      return [p, valors.reduce((s, v) => s + v, 0) / valors.length];
    }),
  );
}

/** Aplica la decisió d'un torn i retorna com queda la partida (sense modificar `cursa`). */
function juga(
  base: Base,
  cursa: Cursa,
  seguent: Seguent,
  eleccio: Exclude<Eleccio, { tipus: "atura" }>,
): Cursa {
  const situacio = situacioArbre(base, seguent.situacio);
  const ctx = contextDe(cursa);
  // El que es podia haver fet: la mitjana de les opcions de l'arbre, amb les regles d'aquest context.
  const opcionsArbre = Object.values(situacio.opcions);
  const totes = opcionsArbre.map((o) => impactesOpcio(o, ctx).impactes);
  const referencia = perIndicador((id) => totes.reduce((sum, i) => sum + i[id], 0) / totes.length);

  let impactes: Impacts;
  let impactesPerfil: Record<string, number> | undefined;
  let regles: Regla[] = [];
  let opcio: OpcioArbre | undefined;
  if (eleccio.tipus === "opcio") {
    opcio = eleccio.opcioArbre ?? situacio.opcions[eleccio.opcio];
    if (!opcio) {
      throw new ArbreError(`La situació ${seguent.situacio} no té l'opció «${eleccio.opcio}».`);
    }
    ({ impactes, regles } = impactesOpcio(opcio, ctx));
    impactesPerfil = opcio.impactesPerfil;
  } else {
    impactes = referencia;
    impactesPerfil = mitjanaImpactesPerfil(opcionsArbre);
  }

  const ajustos = eleccio.tipus === "opcio" ? eleccio.ajustos : {};
  const resultat = resolveTurn(
    cursa.estat,
    { valida: true, impactes, ajustos, referencia, ...(impactesPerfil ? { impactesPerfil } : {}) },
    base.perfils,
  );
  const opcioId = eleccio.tipus === "opcio" ? eleccio.opcio : null;
  const tornJugat: TornJugat = {
    torn: seguent.torn,
    situacio: seguent.situacio,
    opcio: opcioId,
    ...(seguent.diferit ? { diferit: seguent.diferit } : {}),
    impactes: resultat.impactes,
    regles,
    resultat,
    ...(eleccio.tipus === "mitjana" ? { aproximacio: eleccio.motiu } : {}),
  };

  const nousPendents: Pendent[] = (opcio?.diferits ?? []).map((d) => ({
    torn: seguent.torn + d.despres,
    situacio: d.situacio,
    ...(d.si ? { si: d.si } : {}),
    per: d.per,
    origen: { torn: seguent.torn, situacio: seguent.situacio, opcio: opcioId ?? "" },
  }));

  const etiquetes = new Set([...cursa.etiquetes, ...(opcio?.etiquetes ?? [])]);
  const jugades = [...cursa.jugades, seguent.situacio];
  const contextDespres = contextDe({
    ...cursa,
    estat: resultat.estat,
    etiquetes,
    jugades,
  });
  const nousTriggers: Pendent[] = (base.triggers ?? [])
    .filter(
      (trigger) =>
        !jugades.includes(trigger.situacio) &&
        !cursa.pendents.some((pendent) => pendent.situacio === trigger.situacio) &&
        compleix(trigger.si, contextDespres),
    )
    .map((trigger) => ({
      torn: seguent.torn + 1,
      situacio: trigger.situacio,
      per: trigger.per,
      trigger: true,
      origen: { torn: seguent.torn, situacio: seguent.situacio, opcio: opcioId ?? "" },
    }));

  return {
    estat: resultat.estat,
    etiquetes,
    jugades,
    pendents: [...cursa.pendents, ...nousPendents, ...nousTriggers],
    torns: [...cursa.torns, tornJugat],
  };
}

/**
 * Juga el mandat torn a torn. `tria` diu què es decideix a cada situació; si retorna `atura`,
 * la simulació s'atura i `seguent` diu quina situació tocava.
 */
export function simula(
  base: Base,
  llavor: number,
  tria: (situacio: number, torn: number) => Eleccio,
): Simulacio {
  let cursa: Cursa = {
    estat: initialState(base.indicadors, base.perfils),
    etiquetes: new Set(),
    jugades: [],
    pendents: [],
    torns: [],
  };
  let seguent: Seguent | null = null;

  for (
    let torn = 1;
    torn <= base.arbre.mandat.torns || cursa.pendents.some((pendent) => pendent.trigger);
    torn++
  ) {
    const triada = triaSituacio(base, llavor, cursa, torn);
    if (!triada.seguent) break;
    const eleccio = tria(triada.seguent.situacio, torn);
    if (eleccio.tipus === "atura") {
      seguent = triada.seguent;
      break;
    }
    cursa = juga(base, { ...cursa, pendents: triada.pendents }, triada.seguent, eleccio);
  }

  return {
    torns: cursa.torns,
    estat: cursa.estat,
    convivencia: computeConvivencia(Object.values(cursa.estat.satisfaccio)).valor,
    pendents: cursa.pendents,
    seguent,
  };
}

/** Reconstrueix una partida a partir del seu historial. Falla si l'historial no quadra amb l'arbre. */
export function reprodueix(base: Base, partida: Partida): Simulacio {
  return simula(base, partida.llavor, (situacio, torn) => {
    const jugada = partida.historial[torn - 1];
    if (!jugada) return { tipus: "atura" };
    if (jugada.situacio !== situacio) {
      throw new ArbreError(`Al torn ${torn} tocava la situació ${situacio}, no la ${jugada.situacio}.`);
    }
    return {
      tipus: "opcio",
      opcio: jugada.opcio,
      ajustos: jugada.ajustos,
      ...(jugada.proposta ? { opcioArbre: jugada.proposta } : {}),
    };
  });
}

// --- Contrafactuals -------------------------------------------------------------------------

export interface Branca {
  /** Torn i situació on es canvia la decisió, i l'opció alternativa. */
  torn: number;
  situacio: number;
  opcio: string;
  convivencia: number;
  satisfaccio: Record<string, number>;
  /** Torns que s'han hagut d'aproximar (vegeu DECISIONS.md). Buit si el càlcul és exacte. */
  aproximacions: string[];
}

export interface Contrafactuals {
  real: { convivencia: number; satisfaccio: Record<string, number> };
  branques: Branca[];
}

/**
 * Per a cada decisió de la partida i cada opció que no es va triar, torna a jugar el mandat
 * canviant només aquella decisió. La decisió canviada no té ajust de la IA; les altres reaprofiten
 * l'opció i els ajustos reals. Si la branca porta a una situació que no es va jugar, aquell torn
 * compta la mitjana de les seves opcions.
 */
export function contrafactuals(base: Base, partida: Partida): Contrafactuals {
  const real = reprodueix(base, partida);
  if (real.seguent) throw new ArbreError("La partida encara no s'ha acabat.");
  const reals = new Map(partida.historial.map((j) => [j.situacio, j]));

  const branques = partida.historial.flatMap((jugada, index) =>
    Object.keys(situacioArbre(base, jugada.situacio).opcions)
      .sort()
      .filter((opcio) => opcio !== jugada.opcio)
      .map((opcio): Branca => {
        const sim = simula(base, partida.llavor, (situacio): Eleccio => {
          if (situacio === jugada.situacio) return { tipus: "opcio", opcio, ajustos: {} };
          const r = reals.get(situacio);
          if (r) {
            return {
              tipus: "opcio",
              opcio: r.opcio,
              ajustos: r.ajustos,
              ...(r.proposta ? { opcioArbre: r.proposta } : {}),
            };
          }
          return {
            tipus: "mitjana",
            motiu: `La situació ${situacio} no es va jugar: es compta la mitjana de les seves opcions.`,
          };
        });
        return {
          torn: index + 1,
          situacio: jugada.situacio,
          opcio,
          convivencia: sim.convivencia,
          satisfaccio: sim.estat.satisfaccio,
          aproximacions: sim.torns.flatMap((t) => (t.aproximacio ? [t.aproximacio] : [])),
        };
      }),
  );

  return { real: { convivencia: real.convivencia, satisfaccio: real.estat.satisfaccio }, branques };
}
