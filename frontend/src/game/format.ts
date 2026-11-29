import type { FallbackReason } from "../api/types";

/** Text dels canvis de números, sempre amb signe i fletxa per no dependre només del color. */

export type Tendencia = "puja" | "baixa" | "igual";

export const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));

export function tendencia(canvi: number): Tendencia {
  if (canvi > 0) return "puja";
  if (canvi < 0) return "baixa";
  return "igual";
}

/** «50 → 75 (+25)» */
export function canviText(abans: number, despres: number): string {
  const canvi = despres - abans;
  return `${abans} → ${despres} (${canvi === 0 ? "=" : signed(canvi)})`;
}

/** Etiqueta per a lectors de pantalla: «Descans: puja de 50 a 60». */
export function canviLabel(nom: string, abans: number, despres: number): string {
  const t = tendencia(despres - abans);
  return t === "igual" ? `${nom}: es queda a ${despres}` : `${nom}: ${t} de ${abans} a ${despres}`;
}

/** Com està un personatge segons la satisfacció: es veu a la boca del seu retrat. */
export type EstatAnim = "trist" | "neutre" | "content";

/** Satisfacció amb què comença cada perfil (la mateixa que el motor del backend). */
export const SATISFACCIO_INICIAL = 50;

/** Per sota de 40, descontent; de 60 amunt, content; entremig, ni una cosa ni l'altra. */
export function estatAnim(satisfaccio: number): EstatAnim {
  if (satisfaccio < 40) return "trist";
  if (satisfaccio >= 60) return "content";
  return "neutre";
}

/**
 * Parteix una descripció llarga en el que es veu a la fitxa (com a molt `max` caràcters, acabant en una frase
 * sencera si pot ser) i la resta, que va a «Més detalls». Les descripcions curtes no es parteixen.
 */
export function parteixDescripcio(text: string, max = 160): { visible: string; resta: string } {
  const net = text.trim();
  if (net.length <= max) return { visible: net, resta: "" };
  const frases = net.match(/[^.!?]+[.!?]+(\s+|$)/g) ?? [];
  let visible = "";
  for (const frase of frases) {
    if ((visible + frase).trim().length > max) break;
    visible += frase;
  }
  if (!visible.trim()) {
    const tall = net.lastIndexOf(" ", max);
    visible = `${net.slice(0, tall > 0 ? tall : max)}…`;
    return { visible, resta: `…${net.slice(tall > 0 ? tall + 1 : max)}` };
  }
  return { visible: visible.trim(), resta: net.slice(visible.length).trim() };
}

/** Per què la resposta és de reserva, explicat a la persona que juga. */
export const FALLBACK_REASONS: Record<FallbackReason, string> = {
  "mode-reserva": "La IA està desactivada (mode reserva).",
  "sense-proveidor": "El servidor encara no té cap IA configurada.",
  "temps-esgotat": "La IA ha trigat massa a respondre.",
  "error-proveidor": "El servei d'IA ha donat un error.",
  "ia-saturada": "La IA va saturada, fem servir la reserva.",
  "json-invalid": "La IA no ha respost en el format esperat.",
};

export interface CanviPerfil {
  perfil: string;
  nom: string;
  real: number;
  branca: number;
  /** Quant hauria canviat respecte del resultat real (branca − real). */
  diferencia: number;
}

/** Com hauria acabat cada perfil en una branca alternativa, comparat amb la partida real. */
export function comparaBranca(
  perfils: ReadonlyArray<{ id: string; nom: string }>,
  real: Readonly<Record<string, number>>,
  branca: Readonly<Record<string, number>>,
): CanviPerfil[] {
  return perfils.map(({ id, nom }) => {
    const r = real[id] ?? 0;
    const b = branca[id] ?? 0;
    return { perfil: id, nom, real: r, branca: b, diferencia: b - r };
  });
}

/** «Si haguessis triat «X»: convivència A en lloc de B». */
export function fraseBranca(opcio: string, convivenciaBranca: number, convivenciaReal: number): string {
  return `Si haguessis triat «${opcio}»: convivència ${convivenciaBranca} en lloc de ${convivenciaReal}`;
}
