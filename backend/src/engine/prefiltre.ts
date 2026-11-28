/**
 * Prefiltre de la proposta lliure, abans de cridar la IA. Només atura la delegació evident
 * («tria tu», textos massa curts). Si una proposta és ofensiva ho decideix la IA, no una llista.
 */

export const MIN_PARAULES = 4;
/** Les frases de delegació només compten en textos curts: en una proposta llarga poden ser casuals. */
const MAX_PARAULES_DELEGACIO = 12;

const FRASES_DELEGACIO = [
  // català
  "tria tu",
  "tria-ho tu",
  "escull tu",
  "escolleix tu",
  "decideix tu",
  "decideix-ho tu",
  "la millor",
  "la mes adequada",
  "la que vulguis",
  "fes el que creguis",
  "el que creguis",
  "el que tu vulguis",
  "no ho se",
  "no se que fer",
  "m'es igual",
  "qualsevol",
  // castellà
  "elige tu",
  "eligelo tu",
  "decide tu",
  "la mejor",
  "la mas adecuada",
  "la que quieras",
  "haz lo que creas",
  "lo que creas",
  "no lo se",
  "no se que hacer",
  "me da igual",
  "cualquiera",
];

export type Prefiltre = { ok: true } | { ok: false; tipus: "delegacio"; motiu: string };

/** Minúscules, sense accents ni puntuació: per comparar amb la llista. */
function normalitza(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function prefiltra(text: string): Prefiltre {
  const net = normalitza(text);
  const paraules = net ? net.split(" ").length : 0;
  if (paraules < MIN_PARAULES) {
    return { ok: false, tipus: "delegacio", motiu: "La proposta és massa curta: explica què faries tu." };
  }
  if (paraules <= MAX_PARAULES_DELEGACIO) {
    const ambEspais = ` ${net} `;
    if (FRASES_DELEGACIO.some((frase) => ambEspais.includes(` ${frase} `))) {
      return { ok: false, tipus: "delegacio", motiu: "No proposa cap mesura: demana que decideixi el joc." };
    }
  }
  return { ok: true };
}
