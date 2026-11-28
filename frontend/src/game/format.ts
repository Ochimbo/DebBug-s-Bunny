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

/** Per què la resposta és de reserva, explicat a la persona que juga. */
export const FALLBACK_REASONS: Record<FallbackReason, string> = {
  "mode-reserva": "La IA està desactivada (mode reserva).",
  "sense-proveidor": "El servidor encara no té cap IA configurada.",
  "temps-esgotat": "La IA ha trigat massa a respondre.",
  "error-proveidor": "El servei d'IA ha donat un error.",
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
