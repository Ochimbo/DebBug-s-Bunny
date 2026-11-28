import type { AiMode } from "../config.js";
import type { Profile } from "../content/schemas.js";
import { zeroImpacts } from "../engine/index.js";
import { buildRetryMessage, buildUserMessage, type DecidedContext } from "./prompt.js";
import type { LlmMessage, LlmProvider } from "./providers.js";
import { createAiOutputSchema, parseAiOutput, type AiOutput } from "./schema.js";
import { netejaApostrof } from "./textCatala.js";

/** Primer intent + un reintent si el JSON no és vàlid. */
export const MAX_ATTEMPTS = 2;

export type FallbackReason =
  | "mode-reserva"
  | "sense-proveidor"
  | "temps-esgotat"
  | "error-proveidor"
  | "json-invalid";

export type ReactionsResult =
  | { source: "ia"; sortida: AiOutput; intents: number }
  | { source: "reserva"; sortida: AiOutput; motiu: FallbackReason };

export interface ReactionsRequest {
  situacio: string;
  resposta: string;
  /** Impactes i motius que ja ha decidit l'arbre (si n'hi ha). */
  context?: DecidedContext;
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
  logger?: { warn(message: string): void };
}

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
  const schema = createAiOutputSchema(deps.profiles.map((p) => p.id));
  const logger = deps.logger ?? console;
  const fallback = (motiu: FallbackReason): ReactionsResult => ({
    source: "reserva",
    motiu,
    sortida: buildFallbackOutput(deps.profiles),
  });

  return {
    async request({ situacio, resposta, context }) {
      if (deps.mode === "reserva") return fallback("mode-reserva");
      if (!deps.provider) return fallback("sense-proveidor");

      let messages: LlmMessage[] = [
        { role: "user", content: buildUserMessage(situacio, resposta, context) },
      ];
      for (let intent = 1; intent <= MAX_ATTEMPTS; intent++) {
        let raw: string;
        try {
          raw = await completeWithTimeout(deps.provider, deps.systemPrompt, messages, deps.timeoutMs);
        } catch (error) {
          const motiu = error instanceof AiTimeoutError ? "temps-esgotat" : "error-proveidor";
          logger.warn(`[ia] ${motiu} (intent ${intent}): ${errorMessage(error)}`);
          return fallback(motiu);
        }

        const parsed = parseAiOutput(raw, schema);
        if (parsed.ok) {
          return { source: "ia", sortida: netejaSortidaReaccions(parsed.value), intents: intent };
        }

        logger.warn(`[ia] JSON invàlid (intent ${intent}): ${parsed.error}`);
        const previous: LlmMessage[] = raw.trim() ? [{ role: "assistant", content: raw }] : [];
        messages = [...messages, ...previous, { role: "user", content: buildRetryMessage(parsed.error) }];
      }
      return fallback("json-invalid");
    },
  };
}
