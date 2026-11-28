import { PROFILES_PLACEHOLDER } from "../content/loadContent.js";
import type { Profile } from "../content/schemas.js";

/** Omple el prompt de `content/prompts/reaccions.md` amb les fitxes dels perfils. */
export function buildSystemPrompt(template: string, profiles: readonly Profile[]): string {
  const fitxes = profiles.map(
    ({ id, rol, nom, edat, descripcio, necessitats, molesties, horaris, toDeVeu, pesos }) => ({
      id,
      rol,
      nom,
      edat,
      descripcio,
      necessitats,
      molesties,
      horaris,
      toDeVeu,
      pesos,
    }),
  );
  // Amb una funció, els `$` del text no s'interpreten com a patrons de substitució.
  return template.replace(PROFILES_PLACEHOLDER, () => JSON.stringify(fitxes, null, 2));
}

/** Canvia `<` i `>` perquè el text no pugui obrir ni tancar els delimitadors del prompt. */
export function neutralizeDelimiters(text: string): string {
  return text.replaceAll("<", "‹").replaceAll(">", "›").trim();
}

/** Missatge de l'usuari: la situació i la resposta, delimitades i tractades com a dades. */
export function buildUserMessage(situacio: string, resposta: string): string {
  return [
    "<situacio>",
    neutralizeDelimiters(situacio),
    "</situacio>",
    "",
    "<resposta_usuari>",
    neutralizeDelimiters(resposta),
    "</resposta_usuari>",
    "",
    "Valora la resposta seguint les regles i respon només amb l'objecte JSON.",
  ].join("\n");
}

/** Missatge del reintent quan el JSON no és vàlid: li diem què falla. */
export function buildRetryMessage(error: string): string {
  return [
    "La teva resposta anterior no és vàlida:",
    error,
    "",
    "Torna a escriure l'objecte JSON sencer i corregit, sense cap text fora del JSON.",
  ].join("\n");
}
