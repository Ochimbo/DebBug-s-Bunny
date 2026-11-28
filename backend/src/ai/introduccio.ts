/**
 * Introducció d'una situació que arriba per una decisió antiga (conseqüència diferida).
 * Una sola crida a la IA; si falla, triga massa o no està configurada, es fa servir la frase `per`
 * de l'arbre.
 */
import { z } from "zod";
import type { AiMode } from "../config.js";
import { neutralizeDelimiters } from "./prompt.js";
import type { LlmProvider } from "./providers.js";
import { AiTimeoutError, completeWithTimeout, errorMessage } from "./reactions.js";
import { extractJson } from "./schema.js";
import { netejaApostrof } from "./textCatala.js";

const MAX_INTRO_LENGTH = 400;
const introSchema = z.object({ introduccio: z.string().trim().min(1).max(MAX_INTRO_LENGTH) });

export interface IntroRequest {
  /** Títol de la situació i opció de la decisió antiga. */
  decisioAnterior: string;
  /** Frase `per` del diferit. */
  per: string;
  /** Títol i context de la situació nova. */
  situacio: string;
}

export interface IntroResult {
  text: string;
  source: "ia" | "reserva";
}

export interface IntroService {
  request(input: IntroRequest): Promise<IntroResult>;
}

export function buildIntroMessage({ decisioAnterior, per, situacio }: IntroRequest): string {
  return [
    "<decisio_anterior>",
    neutralizeDelimiters(decisioAnterior),
    "</decisio_anterior>",
    "",
    "<motiu>",
    neutralizeDelimiters(per),
    "</motiu>",
    "",
    "<situacio>",
    neutralizeDelimiters(situacio),
    "</situacio>",
    "",
    "Escriu la introducció i respon només amb l'objecte JSON.",
  ].join("\n");
}

export function createIntroService(deps: {
  provider: LlmProvider | null;
  mode: AiMode;
  systemPrompt: string;
  timeoutMs: number;
  logger?: { warn(message: string): void };
}): IntroService {
  const logger = deps.logger ?? console;
  return {
    async request(input) {
      const fallback: IntroResult = { text: input.per, source: "reserva" };
      if (deps.mode === "reserva" || !deps.provider) return fallback;
      try {
        const raw = await completeWithTimeout(
          deps.provider,
          deps.systemPrompt,
          [{ role: "user", content: buildIntroMessage(input) }],
          deps.timeoutMs,
        );
        const json = extractJson(raw);
        const parsed = json.ok ? introSchema.safeParse(json.value) : undefined;
        if (parsed?.success) {
          return { text: netejaApostrof(parsed.data.introduccio), source: "ia" };
        }
        logger.warn("[ia] introducció: la resposta no és vàlida; es fa servir la frase de reserva");
      } catch (error) {
        const motiu = error instanceof AiTimeoutError ? "temps esgotat" : "error del proveïdor";
        logger.warn(`[ia] introducció: ${motiu}: ${errorMessage(error)}`);
      }
      return fallback;
    },
  };
}
