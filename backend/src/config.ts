import { z } from "zod";

const DEFAULT_PORT = 3001;
const DEFAULT_HOST = "0.0.0.0";
const DEFAULT_CORS_ORIGINS = "http://localhost:8081";

/** Una variable buida al .env (p. ex. `HOST=`) compta com si no hi fos. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema);

const envSchema = z.object({
  PORT: optional(z.coerce.number().int().min(1).max(65535).default(DEFAULT_PORT)),
  HOST: optional(z.string().default(DEFAULT_HOST)),
  CORS_ORIGINS: optional(z.string().default(DEFAULT_CORS_ORIGINS)),
  CONTENT_DIR: optional(z.string().optional()),
  AI_MODE: optional(z.enum(["ia", "reserva"]).default("ia")),
});

export type AiMode = "ia" | "reserva";

export interface Config {
  port: number;
  host: string;
  corsOrigins: string[];
  contentDir: string | undefined;
  aiMode: AiMode;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Configuració invàlida a backend/.env:\n${z.prettifyError(result.error)}`);
  }
  const { PORT, HOST, CORS_ORIGINS, CONTENT_DIR, AI_MODE } = result.data;
  return {
    port: PORT,
    host: HOST,
    corsOrigins: CORS_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    contentDir: CONTENT_DIR,
    aiMode: AI_MODE,
  };
}
