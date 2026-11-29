import { PROFILES_PLACEHOLDER } from "../content/loadContent.js";
import type { Profile } from "../content/schemas.js";
import { descriuSeleccioVei, type VeiPersonalitzat } from "../content/veiPersonalitzat.js";
import type { Impacts } from "../engine/index.js";

/** El que l'arbre ja ha decidit: la IA ho rep perquè el text hi quadri. */
export interface DecidedContext {
  impactes: Impacts;
  /** Frases `per` de les regles de context que s'han activat. */
  motius: string[];
  /**
   * Canvi de satisfacció que el joc ja ha calculat per a cada perfil (sense l'ajust de la IA) i per
   * què. La IA ha d'escriure les opinions en el mateix sentit.
   */
  efectes?: EfectePerfil[];
}

export interface EfectePerfil {
  perfil: string;
  canvi: number;
  motiu: string;
}

/** «+12», «−8», «0»: com surt el canvi al bloc `<efecte_per_perfil>`. */
const ambSigne = (canvi: number): string => (canvi > 0 ? `+${canvi}` : canvi < 0 ? `−${-canvi}` : "0");

export interface ContextVei {
  perfil: VeiPersonalitzat;
  satisfaccioAnterior: number;
  historial: string[];
}

const fitxaPerReaccions = (
  { id, rol, nom, edat, descripcio, necessitats, molesties, horaris, toDeVeu, pesos }: Profile,
) => ({ id, rol, nom, edat, descripcio, necessitats, molesties, horaris, toDeVeu, pesos });

/** Omple el prompt de `content/prompts/reaccions.md` amb les fitxes dels perfils. */
export function buildSystemPrompt(template: string, profiles: readonly Profile[]): string {
  const fitxes = profiles.map(fitxaPerReaccions);
  // Amb una funció, els `$` del text no s'interpreten com a patrons de substitució.
  return template.replace(PROFILES_PLACEHOLDER, () => JSON.stringify(fitxes, null, 2));
}

/** Canvia `<` i `>` perquè el text no pugui obrir ni tancar els delimitadors del prompt. */
export function neutralizeDelimiters(text: string): string {
  return text.replaceAll("<", "‹").replaceAll(">", "›").trim();
}

/** Missatge de l'usuari: la situació i la resposta, delimitades i tractades com a dades. */
export function buildUserMessage(situacio: string, resposta: string, context?: DecidedContext, vei?: ContextVei): string {
  const decidit = context
    ? [
        "<impactes_decidits>",
        Object.entries(context.impactes)
          .map(([id, valor]) => `${id}: ${valor}`)
          .join(", "),
        "</impactes_decidits>",
        "",
        "<motius>",
        ...(context.motius.length > 0 ? context.motius.map((m) => `- ${neutralizeDelimiters(m)}`) : ["(cap)"]),
        "</motius>",
        "",
        ...(context.efectes && context.efectes.length > 0
          ? [
              "<efecte_per_perfil>",
              ...context.efectes.map((e) => `- ${e.perfil}: ${ambSigne(e.canvi)} · ${neutralizeDelimiters(e.motiu)}`),
              "</efecte_per_perfil>",
              "",
            ]
          : []),
      ]
    : [];
  const personalitzat = vei ? [
    "<vei_personalitzat>",
    neutralizeDelimiters(JSON.stringify({
      ...fitxaPerReaccions(vei.perfil),
      seleccio: descriuSeleccioVei(vei.perfil.personalitzat.seleccio),
      detalls: vei.perfil.personalitzat.detalls,
      satisfaccioAnterior: vei.satisfaccioAnterior,
      decisionsAnteriors: vei.historial,
    }, null, 2)),
    "</vei_personalitzat>",
    "",
  ] : [];
  return [
    "<situacio>",
    neutralizeDelimiters(situacio),
    "</situacio>",
    "",
    "<resposta_usuari>",
    neutralizeDelimiters(resposta),
    "</resposta_usuari>",
    "",
    ...decidit,
    ...personalitzat,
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
