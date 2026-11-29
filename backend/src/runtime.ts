import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { createIntroService } from "./ai/introduccio.js";
import { createMediadorService } from "./ai/mediador.js";
import { buildPropostaSystemPrompt, createPropostaService } from "./ai/proposta.js";
import { buildSystemPrompt } from "./ai/prompt.js";
import { createAiStats, createProvider, type AiStats } from "./ai/providers.js";
import { createOrtografia } from "./ai/ortografia.js";
import { createReactionsService } from "./ai/reactions.js";
import { createVeiService, type VeiService } from "./ai/veiPersonalitzat.js";
import { loadConfig, type Config } from "./config.js";
import type { Arbre } from "./content/arbre.js";
import {
  loadGame,
  loadIntroPrompt,
  loadMediadorPrompt,
  loadPropostaPrompt,
  loadReactionsPrompt,
  loadSimuladorPrompt,
  loadVeiPrompt,
} from "./content/loadContent.js";
import type { GameContent } from "./content/schemas.js";
import { createDecider, type Decide } from "./decision.js";
import type { Base } from "./engine/arbre.js";
import { createPartidaService, type PartidaService } from "./partida.js";
import {
  buildSimuladorSystemPrompt,
  categoriesDe,
  createSimuladorService,
  maxRefTipic,
  type SimuladorService,
} from "./simulador.js";

const BACKEND_DIR = path.resolve(import.meta.dirname, "..");
const ENV_FILE = path.join(BACKEND_DIR, ".env");
const DEFAULT_CONTENT_DIR = path.resolve(BACKEND_DIR, "../content");

/** Carrega `backend/.env` si existeix. */
export function loadDotEnv(): void {
  if (existsSync(ENV_FILE)) {
    const envKeys = Object.keys(parseEnv(readFileSync(ENV_FILE, "utf8")));
    for (const key of envKeys) {
      if (process.env[key] === "") delete process.env[key];
    }
    process.loadEnvFile(ENV_FILE);
  }
}

export interface AiStatus {
  mode: Config["ai"]["mode"];
  provider: string | null;
  model: string | null;
  /** Crides al proveïdor i errors 429 des que ha arrencat el backend (per a `GET /api/health`). */
  stats?: AiStats;
  /** Hi ha segona clau (`AI_API_KEY_2`) per quan la primera va saturada. */
  clauSecundaria?: boolean;
}

export interface Runtime {
  config: Config;
  content: GameContent;
  arbre: Arbre;
  ai: AiStatus;
  /** Partida amb l'arbre de decisions (l'API del joc). */
  partida: PartidaService;
  vei: VeiService;
  /** «💡 Prova la teva idea»: aïllat del mandat. */
  simulador: SimuladorService;
  torns: number;
  /** Decisió aïllada, sense arbre: només per a `npm run provar`. */
  decide: Decide;
}

/** Munta el joc a partir de la configuració: contingut, prompt, proveïdor d'IA i nucli. */
export async function createRuntime(
  env: Record<string, string | undefined>,
  primeraSituacio?: number,
): Promise<Runtime> {
  const config = loadConfig(env);
  const contentDir = config.contentDir
    ? path.resolve(BACKEND_DIR, config.contentDir)
    : DEFAULT_CONTENT_DIR;
  const [
    { content, arbre, actuacions, triggers },
    reactionsPrompt,
    introPrompt,
    mediadorPrompt,
    propostaPrompt,
    veiPrompt,
    simuladorPrompt,
  ] =
    await Promise.all([
    loadGame(contentDir),
    loadReactionsPrompt(contentDir),
    loadIntroPrompt(contentDir),
    loadMediadorPrompt(contentDir),
    loadPropostaPrompt(contentDir),
    loadVeiPrompt(DEFAULT_CONTENT_DIR),
    loadSimuladorPrompt(contentDir),
  ]);

  // El terminal pot fixar el primer torn per comparar opcions des del mateix estat.
  if (primeraSituacio !== undefined && !arbre.situacions.some((s) => s.situacio === primeraSituacio)) {
    throw new Error(`La situació ${primeraSituacio} no és a l'arbre.`);
  }
  const arbrePartida: Arbre =
    primeraSituacio === undefined
      ? arbre
      : {
          ...arbre,
          mandat: {
            ...arbre.mandat,
            aleatori: false,
            situacions: [primeraSituacio, ...arbre.mandat.situacions.filter((id) => id !== primeraSituacio)],
          },
        };
  const stats = createAiStats();
  const provider = createProvider(config.ai, stats);
  const reactions = createReactionsService({
    provider,
    mode: config.ai.mode,
    profiles: content.perfils,
    systemPrompt: buildSystemPrompt(reactionsPrompt, content.perfils),
    timeoutMs: config.ai.timeoutMs,
    ortografia: createOrtografia({ excepcions: content.perfils.map((p) => p.nom) }),
  });

  const intro = createIntroService({
    provider,
    mode: config.ai.mode,
    systemPrompt: introPrompt,
    timeoutMs: config.ai.timeoutMs,
  });

  const mediador = createMediadorService({
    provider,
    mode: config.ai.mode,
    profiles: content.perfils,
    systemPrompt: mediadorPrompt,
    timeoutMs: config.ai.timeoutMs,
  });

  const propostes = createPropostaService({
    provider,
    mode: config.ai.mode,
    systemPrompt: buildPropostaSystemPrompt(propostaPrompt, content.perfils, actuacions),
    actuacions,
    timeoutMs: config.ai.timeoutMs,
  });

  const base: Base = {
    arbre: arbrePartida,
    perfils: content.perfils,
    indicadors: content.indicadors,
    triggers: triggers.map(({ si, per, situacio }) => ({ si, per, situacio: situacio.id })),
  };
  const diferitsPossibles = arbrePartida.situacions.reduce(
    (total, situacio) =>
      total + Object.values(situacio.opcions).reduce((sum, opcio) => sum + (opcio.diferits?.length ?? 0), 0),
    0,
  );

  return {
    config,
    content,
    arbre: arbrePartida,
    ai: {
      mode: config.ai.mode,
      provider: provider?.name ?? null,
      model: provider?.model ?? null,
      stats,
      clauSecundaria: provider !== null && Boolean(config.ai.apiKey2),
    },
    partida: createPartidaService({ content, base, reactions, intro, mediador, propostes }),
    vei: createVeiService({ provider, systemPrompt: veiPrompt, timeoutMs: config.ai.timeoutMs }),
    simulador: createSimuladorService({
      activat: config.simulador,
      provider,
      mode: config.ai.mode,
      systemPrompt: buildSimuladorSystemPrompt(
        propostaPrompt,
        simuladorPrompt,
        content.perfils,
        actuacions,
        categoriesDe(content.situacions),
      ),
      actuacions,
      categories: categoriesDe(content.situacions),
      perfils: content.perfils,
      indicadors: content.indicadors,
      reactions,
      timeoutMs: config.ai.timeoutMs,
      maxRef: maxRefTipic(arbre),
    }),
    torns: arbrePartida.mandat.torns + triggers.length + diferitsPossibles,
    decide: createDecider({ content, reactions }),
  };
}
