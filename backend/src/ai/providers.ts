import Anthropic from "@anthropic-ai/sdk";
import type { AiConfig } from "../config.js";

/**
 * Proveïdors d'IA intercanviables. Tots reben el prompt de sistema i els missatges i
 * retornen el text de la resposta; la validació i el reintent es fan a `reactions.ts`.
 */

export interface LlmMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LlmRequest {
  system: string;
  messages: LlmMessage[];
  /** S'avorta quan s'esgota el temps límit. */
  signal: AbortSignal;
  /**
   * Temperatura demanada (p. ex. 0 perquè el mateix text doni el mateix resultat). Només l'envien
   * els proveïdors que l'accepten: els models actuals de Claude la rebutgen.
   */
  temperature?: number;
}

export interface LlmProvider {
  readonly name: string;
  readonly model: string;
  complete(request: LlmRequest): Promise<string>;
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

const ANTHROPIC_MAX_TOKENS = 16_000;
/** Ruta sensible a la latència (12 s): esforç baix vol dir menys pensament i resposta més ràpida. */
const ANTHROPIC_EFFORT = "low";
/** Si el model declina per política, l'API ho torna a provar amb un model de reserva. */
const SERVER_FALLBACK_BETA = "server-side-fallback-2026-07-01";

export interface AnthropicOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
  baseUrl?: string;
  fetch?: FetchLike;
}

export function createAnthropicProvider(options: AnthropicOptions): LlmProvider {
  const client = new Anthropic({
    apiKey: options.apiKey,
    baseURL: options.baseUrl,
    timeout: options.timeoutMs,
    // El reintent el decidim nosaltres (només si el JSON no és vàlid).
    maxRetries: 0,
    fetch: options.fetch,
  });

  return {
    name: "anthropic",
    model: options.model,
    async complete({ system, messages, signal }) {
      const response = await client.beta.messages.create(
        {
          model: options.model,
          max_tokens: ANTHROPIC_MAX_TOKENS,
          system,
          messages,
          output_config: { effort: ANTHROPIC_EFFORT },
          betas: [SERVER_FALLBACK_BETA],
          fallbacks: "default",
        },
        { signal },
      );
      if (response.stop_reason === "refusal") {
        throw new Error("El model ha declinat respondre (stop_reason: refusal).");
      }
      return response.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
    },
  };
}

const OPENAI_DEFAULT_BASE_URL = "https://api.openai.com/v1";
const ERROR_BODY_PREVIEW = 300;

export interface OpenAiCompatibleOptions {
  apiKey: string;
  model: string;
  /** OpenAI per defecte; serveix per a qualsevol API compatible (Groq, OpenRouter, Mistral, Gemini, Ollama…). */
  baseUrl?: string;
  fetch?: FetchLike;
}

export function createOpenAiCompatibleProvider(options: OpenAiCompatibleOptions): LlmProvider {
  const url = `${(options.baseUrl ?? OPENAI_DEFAULT_BASE_URL).replace(/\/+$/, "")}/chat/completions`;
  const fetchFn = options.fetch ?? fetch;

  return {
    name: "openai",
    model: options.model,
    async complete({ system, messages, signal, temperature }) {
      const response = await fetchFn(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model,
          messages: [{ role: "system", content: system }, ...messages],
          ...(temperature !== undefined ? { temperature } : {}),
        }),
        signal,
      });
      if (!response.ok) {
        const detail = (await response.text()).slice(0, ERROR_BODY_PREVIEW);
        throw new ProviderHttpError(response.status, `El proveïdor ha respost amb l'error ${response.status}: ${detail}`);
      }
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: unknown } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string") {
        throw new Error("La resposta del proveïdor no porta text.");
      }
      return content;
    },
  };
}

/** Error HTTP del proveïdor, amb el codi d'estat (429 = quota o límit de peticions esgotat). */
export class ProviderHttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ProviderHttpError";
  }
}

const HTTP_TOO_MANY_REQUESTS = 429;

/** El proveïdor diu que va saturat (429). També val per als errors del SDK d'Anthropic, que porten `status`. */
export function esSaturacio(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && "status" in error &&
    (error as { status: unknown }).status === HTTP_TOO_MANY_REQUESTS
  );
}

/** Comptadors que mostra `GET /api/health`. */
export interface AiStats {
  /** Peticions enviades al proveïdor (amb qualsevol clau). */
  crides: number;
  /** Respostes 429 rebudes. */
  errors429: number;
  /** Peticions que han anat per la segona clau. */
  cridesClau2: number;
}

export const createAiStats = (): AiStats => ({ crides: 0, errors429: 0, cridesClau2: 0 });

/** Després d'un 429, durant aquest temps es comença per l'altra clau (la quota de Gemini és per minut). */
export const SATURACIO_MS = 60_000;

/**
 * Compta les crides i, si hi ha segona clau, la fa servir quan la primera retorna 429. Una clau que ha
 * donat 429 queda «saturada» durant `SATURACIO_MS` i, mentrestant, es comença per l'altra. Si totes dues
 * retornen 429, es llança l'últim error (la capa de reaccions el converteix en reserva «ia-saturada»).
 */
export function ambClauSecundaria(
  principal: LlmProvider,
  secundaria: LlmProvider | null,
  stats: AiStats,
  ara: () => number = Date.now,
): LlmProvider {
  const claus = [principal, ...(secundaria ? [secundaria] : [])];
  const saturadaFins = new Map<LlmProvider, number>();
  return {
    name: principal.name,
    model: principal.model,
    async complete(request) {
      // Primer les claus que no estan saturades ara mateix, en l'ordre configurat (la principal primer).
      const moment = ara();
      const saturada = (clau: LlmProvider) => ((saturadaFins.get(clau) ?? 0) > moment ? saturadaFins.get(clau)! : 0);
      const ordre = [...claus].sort((a, b) => saturada(a) - saturada(b));
      let darrer: unknown;
      for (const clau of ordre) {
        stats.crides++;
        if (clau !== principal) stats.cridesClau2++;
        try {
          return await clau.complete(request);
        } catch (error) {
          if (!esSaturacio(error)) throw error;
          stats.errors429++;
          saturadaFins.set(clau, ara() + SATURACIO_MS);
          darrer = error;
        }
      }
      throw darrer;
    },
  };
}

/**
 * Crea el proveïdor configurat a `backend/.env`, o `null` si no n'hi ha (aleshores, reserva). Si hi ha
 * `AI_API_KEY_2`, la fa servir quan la primera clau retorna 429. Compta les crides a `stats`.
 */
export function createProvider(config: AiConfig, stats: AiStats = createAiStats()): LlmProvider | null {
  if (config.mode === "reserva" || !config.provider || !config.model || !config.apiKey) {
    return null;
  }
  const { provider, model, baseUrl, timeoutMs } = config;
  const amb = (apiKey: string): LlmProvider =>
    provider === "anthropic"
      ? createAnthropicProvider({ apiKey, model, baseUrl, timeoutMs })
      : createOpenAiCompatibleProvider({ apiKey, model, baseUrl });
  return ambClauSecundaria(amb(config.apiKey), config.apiKey2 ? amb(config.apiKey2) : null, stats);
}
