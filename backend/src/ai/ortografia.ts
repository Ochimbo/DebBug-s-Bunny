/**
 * Verificació ortogràfica dels textos de la IA (conseqüència, interpretació i opinions) amb Hunspell i
 * el diccionari català de `dictionary-ca`. Fem servir `hunspell-asm` (Hunspell compilat a WASM) i no
 * `nspell`: amb el diccionari català, `nspell` tarda més de 3 minuts i ~1 GB de memòria a carregar-lo,
 * i `hunspell-asm` ho fa en menys d'un segon.
 *
 * No bloqueja mai la partida: si el diccionari no es pot carregar, no es revisa res.
 */
import { loadModule } from "hunspell-asm";

/**
 * Paraules que el diccionari no coneix però que són correctes al joc: llocs i paraules col·loquials
 * que dona com a desconegudes (falsos positius). Els noms dels personatges s'hi afegeixen des de
 * `profiles.json`.
 */
export const EXCEPCIONS = [
  // llocs
  "Lleida",
  "Paeria",
  "Segre",
  // col·loquials correctes que el diccionari no té
  "finde",
  "guai",
  "guais",
];

export interface Ortografia {
  /** Les paraules desconegudes dels textos (sense repetir), o cap si no s'ha pogut carregar el diccionari. */
  paraulesDubtoses(textos: readonly string[]): Promise<string[]>;
}

/** Una paraula: lletres (amb la ela geminada), i apòstrofs o guionets entre lletres. */
const PARAULA = /[\p{L}·]+(?:['’-][\p{L}·]+)*/gu;

/** Separa les paraules d'un text. Els números i els signes no compten. */
export function paraulesDe(text: string): string[] {
  return text.replace(/’/g, "'").match(PARAULA) ?? [];
}

export type Comprovador = (paraula: string) => boolean;

/** Carrega Hunspell amb el diccionari català. */
async function carregaHunspell(): Promise<Comprovador> {
  const [{ default: diccionari }, factory] = await Promise.all([import("dictionary-ca"), loadModule()]);
  const { aff, dic } = diccionari;
  const hunspell = factory.create(factory.mountBuffer(aff, "ca.aff"), factory.mountBuffer(dic, "ca.dic"));
  return (paraula) => hunspell.spell(paraula);
}

/** Correcta si la coneix el diccionari, si és una excepció o, si porta apòstrof o guionet, si ho són totes les parts. */
function esCorrecta(paraula: string, comprova: Comprovador, excepcions: ReadonlySet<string>): boolean {
  const coneguda = (p: string) => p.length === 1 || excepcions.has(p.toLowerCase()) || comprova(p);
  // Sigles (ONG, AMPA).
  if (paraula.length > 1 && paraula === paraula.toUpperCase()) return true;
  if (coneguda(paraula)) return true;
  const parts = paraula.split(/['-]/).filter(Boolean);
  return parts.length > 1 && parts.every(coneguda);
}

/**
 * Crea el verificador. El diccionari es carrega una sola vegada, la primera vegada que cal.
 * `comprovador` és per als tests (un diccionari fals); per defecte, Hunspell amb `dictionary-ca`.
 */
export function createOrtografia(
  deps: {
    excepcions?: readonly string[];
    comprovador?: () => Promise<Comprovador>;
    logger?: { warn(message: string): void };
  } = {},
): Ortografia {
  const logger = deps.logger ?? console;
  const excepcions = new Set([...EXCEPCIONS, ...(deps.excepcions ?? [])].map((p) => p.toLowerCase()));
  let carregant: Promise<Comprovador | null> | undefined;
  const comprovador = () =>
    (carregant ??= (deps.comprovador ?? carregaHunspell)().catch((error: unknown) => {
      const missatge = error instanceof Error ? error.message : String(error);
      logger.warn(`[ortografia] no s'ha pogut carregar el diccionari: ${missatge}`);
      return null;
    }));

  return {
    async paraulesDubtoses(textos) {
      const comprova = await comprovador();
      if (!comprova) return [];
      const dubtoses = new Set<string>();
      for (const text of textos) {
        for (const paraula of paraulesDe(text)) {
          if (!esCorrecta(paraula, comprova, excepcions)) dubtoses.add(paraula);
        }
      }
      return [...dubtoses];
    },
  };
}
