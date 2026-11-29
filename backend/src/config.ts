import { z } from "zod";

const DEFAULT_PORT = 3001;
const DEFAULT_HOST = "0.0.0.0";
const DEFAULT_CORS_ORIGINS = "http://localhost:8081";

export const AI_PROVIDERS = ["anthropic", "openai"] as const;
export type AiProviderName = (typeof AI_PROVIDERS)[number];
/** Model per defecte si AI_PROVIDER=anthropic i AI_MODEL és buit. */
export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-5";
export const DEFAULT_AI_TIMEOUT_MS = 12_000;
const MIN_AI_TIMEOUT_MS = 1_000;
const MAX_AI_TIMEOUT_MS = 60_000;

/** Una variable buida al .env (p. ex. `HOST=`) compta com si no hi fos. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema);

const envSchema = z
  .object({
    PORT: optional(z.coerce.number().int().min(1).max(65535).default(DEFAULT_PORT)),
    HOST: optional(z.string().default(DEFAULT_HOST)),
    CORS_ORIGINS: optional(z.string().default(DEFAULT_CORS_ORIGINS)),
    CONTENT_DIR: optional(z.string().optional()),
    AI_MODE: optional(z.enum(["ia", "reserva"]).default("ia")),
    /** «💡 Prova la teva idea»: `1` o `true` l'activa. Per defecte, desactivat. */
    FEATURE_SIMULADOR: optional(z.enum(["0", "1", "false", "true"]).default("0")),
    AI_PROVIDER: optional(z.enum(AI_PROVIDERS).optional()),
    AI_MODEL: optional(z.string().trim().optional()),
    AI_API_KEY: optional(z.string().trim().optional()),
    /** Segona clau (d'un altre projecte): es fa servir si la primera retorna 429. Opcional. */
    AI_API_KEY_2: optional(z.string().trim().optional()),
    AI_BASE_URL: optional(z.url().optional()),
    AI_TIMEOUT_MS: optional(
      z.coerce
        .number()
        .int()
        .min(MIN_AI_TIMEOUT_MS)
        .max(MAX_AI_TIMEOUT_MS)
        .default(DEFAULT_AI_TIMEOUT_MS),
    ),
  })
  .superRefine((env, ctx) => {
    if (!env.AI_PROVIDER || env.AI_MODE === "reserva") return;
    if (!env.AI_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["AI_API_KEY"],
        message: `cal la clau de ${env.AI_PROVIDER} (o posa AI_MODE=reserva per provar sense IA)`,
      });
    }
    if (env.AI_PROVIDER === "openai" && !env.AI_MODEL) {
      ctx.addIssue({ code: "custom", path: ["AI_MODEL"], message: "cal indicar quin model fer servir" });
    }
  });

export type AiMode = "ia" | "reserva";

export interface AiConfig {
  mode: AiMode;
  provider: AiProviderName | undefined;
  model: string | undefined;
  /** Secret: no s'ha d'escriure mai als registres. */
  apiKey: string | undefined;
  /** Segona clau, també secreta: només s'usa quan la primera retorna 429 (quota esgotada). */
  apiKey2: string | undefined;
  baseUrl: string | undefined;
  timeoutMs: number;
}

export interface Config {
  port: number;
  host: string;
  corsOrigins: string[];
  contentDir: string | undefined;
  ai: AiConfig;
  /** Interruptor del simulador «💡 Prova la teva idea» (`FEATURE_SIMULADOR`). */
  simulador: boolean;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Configuració invàlida a backend/.env:\n${z.prettifyError(result.error)}`);
  }
  const data = result.data;
  return {
    port: data.PORT,
    host: data.HOST,
    corsOrigins: data.CORS_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    contentDir: data.CONTENT_DIR,
    simulador: data.FEATURE_SIMULADOR === "1" || data.FEATURE_SIMULADOR === "true",
    ai: {
      mode: data.AI_MODE,
      provider: data.AI_PROVIDER,
      model:
        data.AI_MODEL ?? (data.AI_PROVIDER === "anthropic" ? DEFAULT_ANTHROPIC_MODEL : undefined),
      apiKey: data.AI_API_KEY,
      apiKey2: data.AI_API_KEY_2,
      baseUrl: data.AI_BASE_URL,
      timeoutMs: data.AI_TIMEOUT_MS,
    },
  };
}
