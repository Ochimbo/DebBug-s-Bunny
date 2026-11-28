import { existsSync } from "node:fs";
import path from "node:path";
import { buildSystemPrompt } from "./ai/prompt.js";
import { createProvider } from "./ai/providers.js";
import { createReactionsService } from "./ai/reactions.js";
import { loadConfig, type Config } from "./config.js";
import { loadContent, loadReactionsPrompt } from "./content/loadContent.js";
import type { GameContent } from "./content/schemas.js";
import { createDecider, type Decide } from "./decision.js";

const BACKEND_DIR = path.resolve(import.meta.dirname, "..");
const ENV_FILE = path.join(BACKEND_DIR, ".env");
const DEFAULT_CONTENT_DIR = path.resolve(BACKEND_DIR, "../content");

/** Carrega `backend/.env` si existeix. */
export function loadDotEnv(): void {
  if (existsSync(ENV_FILE)) {
    process.loadEnvFile(ENV_FILE);
  }
}

export interface AiStatus {
  mode: Config["ai"]["mode"];
  provider: string | null;
  model: string | null;
}

export interface Runtime {
  config: Config;
  content: GameContent;
  ai: AiStatus;
  decide: Decide;
}

/** Munta el joc a partir de la configuració: contingut, prompt, proveïdor d'IA i nucli. */
export async function createRuntime(env: Record<string, string | undefined>): Promise<Runtime> {
  const config = loadConfig(env);
  const contentDir = config.contentDir
    ? path.resolve(BACKEND_DIR, config.contentDir)
    : DEFAULT_CONTENT_DIR;
  const [content, reactionsPrompt] = await Promise.all([
    loadContent(contentDir),
    loadReactionsPrompt(contentDir),
  ]);

  const provider = createProvider(config.ai);
  const reactions = createReactionsService({
    provider,
    mode: config.ai.mode,
    profiles: content.perfils,
    systemPrompt: buildSystemPrompt(reactionsPrompt, content.perfils),
    timeoutMs: config.ai.timeoutMs,
  });

  return {
    config,
    content,
    ai: { mode: config.ai.mode, provider: provider?.name ?? null, model: provider?.model ?? null },
    decide: createDecider({ content, reactions }),
  };
}
