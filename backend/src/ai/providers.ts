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
        throw new Error(`El proveïdor ha respost amb l'error ${response.status}: ${detail}`);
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

/** Crea el proveïdor configurat a `backend/.env`, o `null` si no n'hi ha (aleshores, reserva). */
export function createProvider(config: AiConfig): LlmProvider | null {
  if (config.mode === "reserva" || !config.provider || !config.model || !config.apiKey) {
    return null;
  }
  const common = { apiKey: config.apiKey, model: config.model, baseUrl: config.baseUrl };
  return config.provider === "anthropic"
    ? createAnthropicProvider({ ...common, timeoutMs: config.timeoutMs })
    : createOpenAiCompatibleProvider(common);
}
