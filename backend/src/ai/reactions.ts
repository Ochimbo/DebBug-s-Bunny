import type { AiMode } from "../config.js";
import type { Profile } from "../content/schemas.js";
import { VEI_PERSONALITZAT_ID } from "../content/veiPersonalitzat.js";
import { zeroImpacts } from "../engine/index.js";
import { buildRetryMessage, buildUserMessage, type ContextVei, type DecidedContext } from "./prompt.js";
import { esSaturacio, type LlmMessage, type LlmProvider } from "./providers.js";
import { createAiOutputSchema, parseAiOutput, type AiOutput } from "./schema.js";
import { paraulesDe, type Ortografia } from "./ortografia.js";
import { netejaApostrof } from "./textCatala.js";

/** Primer intent + un reintent si el JSON no és vàlid. */
export const MAX_ATTEMPTS = 2;
/** Temperatura màxima de les opinions: prou varietat sense paraules inventades. */
export const TEMPERATURA_OPINIONS = 0.5;

export type FallbackReason =
  | "mode-reserva"
  | "sense-proveidor"
  | "temps-esgotat"
  | "error-proveidor"
  /** El proveïdor ha retornat 429 (quota o límit per minut), també amb la segona clau si n'hi ha. */
  | "ia-saturada"
  | "json-invalid";

export type ReactionsResult =
  | { source: "ia"; sortida: AiOutput; intents: number }
  | { source: "reserva"; sortida: AiOutput; motiu: FallbackReason };

export interface ReactionsRequest {
  situacio: string;
  resposta: string;
  /** Impactes i motius que ja ha decidit l'arbre (si n'hi ha). */
  context?: DecidedContext;
  vei?: ContextVei;
}

export interface ReactionsService {
  request(input: ReactionsRequest): Promise<ReactionsResult>;
}

export interface ReactionsDeps {
  provider: LlmProvider | null;
  mode: AiMode;
  profiles: readonly Profile[];
  systemPrompt: string;
  timeoutMs: number;
  /** Si hi és, revisa l'ortografia de la conseqüència, la interpretació i les opinions. */
  ortografia?: Ortografia;
  logger?: { warn(message: string): void };
}

/** Els textos de la sortida que llegeix la persona que juga. */
export const textosDe = (sortida: AiOutput): string[] => [
  sortida.interpretacio,
  sortida.consequencia,
  ...sortida.reaccions.map((r) => r.opinio),
];

export const buildCorreccioOrtografica = (paraules: readonly string[]): string =>
  `Corregeix aquestes paraules: ${paraules.join(", ")}. No existeixen en català o tenen faltes. ` +
  "Reescriu les frases on surten amb paraules catalanes habituals, sense repetir-les, i torna a escriure " +
  "l'objecte JSON sencer amb la resta igual.";

export const FALLBACK_TEXT = {
  interpretacio: "Resposta de reserva: la IA no ha pogut valorar la proposta.",
  consequencia: "De moment la plaça no canvia: la proposta queda pendent de valorar.",
  motiu: "Resposta de reserva, sense valoració de la IA.",
} as const;

function netejaSortidaReaccions(sortida: AiOutput): AiOutput {
  return {
    ...sortida,
    interpretacio: netejaApostrof(sortida.interpretacio),
    consequencia: netejaApostrof(sortida.consequencia),
    reaccions: sortida.reaccions.map((reaccio) => ({
      ...reaccio,
      opinio: netejaApostrof(reaccio.opinio),
      motiu: netejaApostrof(reaccio.motiu),
    })),
  };
}

/** Resposta de reserva: no mou cap número i cada perfil diu la seva frase de `profiles.json`. */
export function buildFallbackOutput(profiles: readonly Profile[]): AiOutput {
  return {
    interpretacio: FALLBACK_TEXT.interpretacio,
    valida: true,
    consequencia: FALLBACK_TEXT.consequencia,
    impactes: zeroImpacts(),
    reaccions: profiles.map((profile) => ({
      perfil: profile.id,
      opinio: profile.reaccioReserva,
      ajust: 0,
      motiu: FALLBACK_TEXT.motiu,
    })),
  };
}

export class AiTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`La IA ha trigat més de ${timeoutMs} ms`);
    this.name = "AiTimeoutError";
  }
}

/** Crida el proveïdor amb temps límit: si s'esgota, avorta la petició i falla. */
export async function completeWithTimeout(
  provider: LlmProvider,
  system: string,
  messages: LlmMessage[],
  timeoutMs: number,
  temperature?: number,
): Promise<string> {
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new AiTimeoutError(timeoutMs)), timeoutMs);
  });
  try {
    return await Promise.race([
      provider.complete({
        system,
        messages,
        signal: controller.signal,
        ...(temperature !== undefined ? { temperature } : {}),
      }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
    // Si la IA encara responia, tallem la petició.
    controller.abort();
  }
}

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export function createReactionsService(deps: ReactionsDeps): ReactionsService {
  const ids = deps.profiles.map((p) => p.id);
  const schemaBase = createAiOutputSchema(ids);
  const schemaAmbVei = createAiOutputSchema([...ids, VEI_PERSONALITZAT_ID]);
  const logger = deps.logger ?? console;
  type OutputSchema = ReturnType<typeof createAiOutputSchema>;

  type Intent =
    | { ok: true; sortida: AiOutput; raw: string }
    | { ok: false; motiu: FallbackReason; error?: string; raw?: string };

  /** Una crida a la IA i la validació del JSON. */
  async function intenta(
    provider: LlmProvider, messages: LlmMessage[], intent: number, schema: OutputSchema,
  ): Promise<Intent> {
    let raw: string;
    try {
      raw = await completeWithTimeout(provider, deps.systemPrompt, messages, deps.timeoutMs, TEMPERATURA_OPINIONS);
    } catch (error) {
      const motiu: FallbackReason =
        error instanceof AiTimeoutError ? "temps-esgotat" : esSaturacio(error) ? "ia-saturada" : "error-proveidor";
      logger.warn(`[ia] ${motiu} (intent ${intent}): ${errorMessage(error)}`);
      return { ok: false, motiu };
    }
    const parsed = parseAiOutput(raw, schema);
    if (parsed.ok) return { ok: true, sortida: netejaSortidaReaccions(parsed.value), raw };
    logger.warn(`[ia] JSON invàlid (intent ${intent}): ${parsed.error}`);
    return { ok: false, motiu: "json-invalid", error: parsed.error, raw };
  }

  const amb = (messages: LlmMessage[], raw: string, correccio: string): LlmMessage[] => [
    ...messages,
    ...(raw.trim() ? [{ role: "assistant" as const, content: raw }] : []),
    { role: "user", content: correccio },
  ];

  /**
   * Un sol reintent si hi ha paraules desconegudes. Si encara n'hi ha (o el reintent falla), es queda la
   * resposta amb menys paraules dubtoses i s'apunten al registre per revisar-les: la partida no s'atura.
   */
  async function revisaOrtografia(
    provider: LlmProvider,
    messages: LlmMessage[],
    primera: { sortida: AiOutput; raw: string },
    intents: number,
    schema: OutputSchema,
    nomVei?: string,
  ): Promise<ReactionsResult> {
    const ortografia = deps.ortografia;
    if (!ortografia) return { source: "ia", sortida: primera.sortida, intents };
    const excepcions = new Set(nomVei ? paraulesDe(nomVei.toLowerCase()) : []);
    const comprova = async (sortida: AiOutput) =>
      (await ortografia.paraulesDubtoses(textosDe(sortida))).filter((p) => !excepcions.has(p.toLowerCase()));
    const dubtoses = await comprova(primera.sortida);
    if (dubtoses.length === 0) return { source: "ia", sortida: primera.sortida, intents };

    logger.warn(`[ortografia] reintent per paraules dubtoses: ${dubtoses.join(", ")}`);
    const segona = await intenta(provider, amb(messages, primera.raw, buildCorreccioOrtografica(dubtoses)), intents + 1, schema);
    const encara = segona.ok ? await comprova(segona.sortida) : dubtoses;
    if (segona.ok && encara.length === 0) return { source: "ia", sortida: segona.sortida, intents: intents + 1 };

    const millor = segona.ok && encara.length <= dubtoses.length ? segona.sortida : primera.sortida;
    const queden = millor === primera.sortida ? dubtoses : encara;
    logger.warn(`[ortografia] es manté la resposta amb paraules dubtoses, per revisar: ${queden.join(", ")}`);
    return { source: "ia", sortida: millor, intents: intents + 1 };
  }

  return {
    async request({ situacio, resposta, context, vei }) {
      const schema = vei ? schemaAmbVei : schemaBase;
      const fallback = (motiu: FallbackReason): ReactionsResult => ({
        source: "reserva",
        motiu,
        sortida: buildFallbackOutput(vei ? [...deps.profiles, vei.perfil] : deps.profiles),
      });
      if (deps.mode === "reserva") return fallback("mode-reserva");
      const provider = deps.provider;
      if (!provider) return fallback("sense-proveidor");

      let messages: LlmMessage[] = [
        { role: "user", content: buildUserMessage(situacio, resposta, context, vei) },
      ];
      for (let intent = 1; intent <= MAX_ATTEMPTS; intent++) {
        const resultat = await intenta(provider, messages, intent, schema);
        if (resultat.ok) return revisaOrtografia(provider, messages, resultat, intent, schema, vei?.perfil.nom);
        if (resultat.motiu !== "json-invalid") return fallback(resultat.motiu);
        messages = amb(messages, resultat.raw ?? "", buildRetryMessage(resultat.error ?? "JSON invàlid"));
      }
      return fallback("json-invalid");
    },
  };
}
