/**
 * Proposta del jugador: la IA en genera una opció nova (mateix format que les de l'arbre) i el codi la
 * verifica (`engine/proposta.ts`). Un sol reintent si el JSON no és vàlid o l'escala no quadra.
 * Si la IA falla, no s'inventa cap resultat. El text del jugador no s'escriu mai als registres, i a la
 * memòria cau només hi van les propostes vàlides.
 */
import type { z } from "zod";
import type { AiMode } from "../config.js";
import type { Actuacio, SituacioArbre } from "../content/arbre.js";
import { ACTUACIONS_PLACEHOLDER, PROFILES_PLACEHOLDER } from "../content/loadContent.js";
import type { Profile } from "../content/schemas.js";
import type { Impacts } from "../engine/index.js";
import {
  problemaEscala,
  propostaIaSchema,
  sumaMaximaReferencia,
  verificaProposta,
  type PropostaIa,
  type PropostaVerificada,
} from "../engine/proposta.js";
import { buildRetryMessage, neutralizeDelimiters } from "./prompt.js";
import type { LlmMessage, LlmProvider } from "./providers.js";
import { completeWithTimeout, errorMessage } from "./reactions.js";
import { extractJson } from "./schema.js";
import { netejaApostrof } from "./textCatala.js";

export const MAX_ATTEMPTS_PROPOSTA = 2;
const MAX_MEMORIA = 500;
/** El mateix text ha de donar el mateix resultat. */
const TEMPERATURA = 0;

export interface PropostaRequest {
  /** Per a la memòria cau, junt amb el text. */
  situacioId: string;
  /** Títol i context de la situació. */
  situacio: string;
  /** Les opcions de la biblioteca amb els seus impactes: referència d'escala. */
  referencia: Array<{ text: string; impactesBase: Impacts }>;
  situacioArbre: SituacioArbre;
  /** Decisions anteriors, una per línia. */
  historial: string[];
  /** Text del jugador, ja netejat. */
  text: string;
}

export type PropostaResult =
  | { ok: true; proposta: PropostaVerificada; desDeMemoria: boolean }
  | { ok: false; motiu: "sense-ia" | "error-ia" };

export interface PropostaService {
  readonly disponible: boolean;
  request(input: PropostaRequest): Promise<PropostaResult>;
  /** La proposta ja analitzada per a aquest text, si encara és a la memòria. */
  deMemoria(situacioId: string, text: string): PropostaVerificada | undefined;
}

/** Text normalitzat per a la memòria cau: sense majúscules, espais repetits ni puntuació final. */
export function normalitzaProposta(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim().replace(/[.!?…]+$/u, "");
}

export function buildPropostaSystemPrompt(
  template: string,
  perfils: readonly Profile[],
  actuacions: readonly Actuacio[],
): string {
  const fitxes = perfils.map(({ id, rol, nom, necessitats, molesties, pesos }) => ({
    id,
    rol,
    nom,
    necessitats,
    molesties,
    pesos,
  }));
  const llista = actuacions.map((a) => `- ${a.id}: ${a.descripcio}`).join("\n");
  return template
    .replace(PROFILES_PLACEHOLDER, () => JSON.stringify(fitxes, null, 2))
    .replace(ACTUACIONS_PLACEHOLDER, () => llista);
}

export function buildPropostaMessage(input: PropostaRequest): string {
  const referencia = input.referencia
    .map((o, i) => {
      const suma = Object.values(o.impactesBase).reduce((a, b) => a + b, 0);
      const impactes = Object.entries(o.impactesBase)
        .map(([id, v]) => `${id}: ${v}`)
        .join(", ");
      return `${i + 1}. ${neutralizeDelimiters(o.text)}\n   impactes: ${impactes} (suma ${suma})`;
    })
    .join("\n");
  return [
    "<situacio>",
    neutralizeDelimiters(input.situacio),
    "</situacio>",
    "",
    "<opcions_referencia>",
    referencia,
    `La millor suma de referència és ${sumaMaximaReferencia(input.situacioArbre)}.`,
    "</opcions_referencia>",
    "",
    "<historial>",
    input.historial.length > 0 ? input.historial.map(neutralizeDelimiters).join("\n") : "(primera decisió)",
    "</historial>",
    "",
    "<proposta_usuari>",
    neutralizeDelimiters(input.text),
    "</proposta_usuari>",
    "",
    "Analitza la proposta seguint les instruccions i respon només amb l'objecte JSON.",
  ].join("\n");
}

const neteja = (ia: PropostaIa): PropostaIa => ({
  ...ia,
  text: netejaApostrof(ia.text),
  consequencia: netejaApostrof(ia.consequencia),
  interpretacio: netejaApostrof(ia.interpretacio),
  motiuViabilitat: netejaApostrof(ia.motiuViabilitat),
  invalidacio: ia.invalidacio && { ...ia.invalidacio, motiu: netejaApostrof(ia.invalidacio.motiu) },
  justificacio: Object.fromEntries(
    Object.entries(ia.justificacio).map(([id, frase]) => [id, netejaApostrof(frase)]),
  ) as PropostaIa["justificacio"],
});

export function createPropostaService(deps: {
  provider: LlmProvider | null;
  mode: AiMode;
  systemPrompt: string;
  actuacions: readonly Actuacio[];
  timeoutMs: number;
  logger?: { warn(message: string): void };
}): PropostaService {
  const logger = deps.logger ?? console;
  const actuacions = new Set(deps.actuacions.map((a) => a.id));
  const memoria = new Map<string, PropostaVerificada>();
  const clau = (situacioId: string, text: string) => `${situacioId}|${normalitzaProposta(text)}`;
  const desa = (key: string, proposta: PropostaVerificada) => {
    // Només les vàlides: el text d'una proposta ofensiva no ha de quedar enlloc.
    if (!proposta.valida) return;
    if (memoria.size >= MAX_MEMORIA) memoria.delete(memoria.keys().next().value!);
    memoria.set(key, proposta);
  };
  const provider = deps.mode === "reserva" ? null : deps.provider;

  return {
    disponible: provider !== null,
    deMemoria: (situacioId, text) => memoria.get(clau(situacioId, text)),

    async request(input) {
      if (!provider) return { ok: false, motiu: "sense-ia" };
      const key = clau(input.situacioId, input.text);
      const guardada = memoria.get(key);
      if (guardada) return { ok: true, proposta: guardada, desDeMemoria: true };

      const resultat = await analitzaAmbReintent({
        provider,
        systemPrompt: deps.systemPrompt,
        missatge: buildPropostaMessage(input),
        schema: propostaIaSchema,
        actuacions,
        maxRef: sumaMaximaReferencia(input.situacioArbre),
        timeoutMs: deps.timeoutMs,
        logger,
        nom: "proposta",
      });
      if (!resultat.ok) return { ok: false, motiu: "error-ia" };
      desa(key, resultat.proposta);
      return { ok: true, proposta: resultat.proposta, desDeMemoria: false };
    },
  };
}

/**
 * El procés de la proposta lliure, compartit amb el simulador: crida la IA (temperatura 0), valida
 * l'esquema i l'escala, fa un sol reintent si cal i verifica el resultat amb `verificaProposta`.
 * Si el proveïdor falla o el JSON no és vàlid dues vegades, `ok: false`: no s'inventa res.
 */
export async function analitzaAmbReintent<T extends PropostaIa>(opts: {
  provider: LlmProvider;
  systemPrompt: string;
  missatge: string;
  schema: z.ZodType<T>;
  actuacions: ReadonlySet<string>;
  maxRef: number;
  timeoutMs: number;
  logger: { warn(message: string): void };
  /** Per als registres: «proposta» o «simulador». */
  nom: string;
  requereixEtiquetes?: boolean;
}): Promise<{ ok: true; ia: T; proposta: PropostaVerificada } | { ok: false }> {
  let messages: LlmMessage[] = [{ role: "user", content: opts.missatge }];
  for (let intent = 1; intent <= MAX_ATTEMPTS_PROPOSTA; intent++) {
    let raw: string;
    try {
      raw = await completeWithTimeout(opts.provider, opts.systemPrompt, messages, opts.timeoutMs, TEMPERATURA);
    } catch (error) {
      opts.logger.warn(`[ia] ${opts.nom}: error del proveïdor (intent ${intent}): ${errorMessage(error)}`);
      return { ok: false };
    }

    const json = extractJson(raw);
    const parsed = json.ok ? opts.schema.safeParse(json.value) : undefined;
    let ia: T | undefined;
    let correccio: string | null;
    if (!parsed?.success) {
      correccio = buildRetryMessage(json.ok ? (parsed?.error.message ?? "JSON invàlid") : json.error);
    } else {
      ia = { ...parsed.data, ...neteja(parsed.data) };
      const etiquetada = opts.requereixEtiquetes === false || ia.etiquetes.some((e) => opts.actuacions.has(e));
      const comptable = ia.valida && !ia.invalidacio && etiquetada;
      const escala = comptable ? problemaEscala(ia.impactesBase, opts.maxRef) : null;
      correccio = escala ? `${escala}\nTorna a escriure l'objecte JSON sencer amb els impactes revisats.` : null;
    }

    // L'escala que encara no quadra després del reintent la retalla verificaProposta.
    if (ia && (!correccio || intent === MAX_ATTEMPTS_PROPOSTA)) {
      const proposta = verificaProposta(ia, {
        actuacions: opts.actuacions,
        maxRef: opts.maxRef,
        ...(opts.requereixEtiquetes !== undefined ? { requereixEtiquetes: opts.requereixEtiquetes } : {}),
      });
      return { ok: true, ia, proposta };
    }
    opts.logger.warn(`[ia] ${opts.nom}: cal reintentar (intent ${intent})`);
    messages = [
      ...messages,
      ...(raw.trim() ? [{ role: "assistant" as const, content: raw }] : []),
      { role: "user", content: correccio ?? buildRetryMessage("Resposta no vàlida.") },
    ];
  }
  return { ok: false };
}
