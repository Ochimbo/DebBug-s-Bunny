/**
 * Prova el nucli del joc des del terminal, sense app:
 *   npm run provar -- "<situació o id de situació>" "<resposta>"
 */
import { describeScenario } from "../decision.js";
import { createRuntime, loadDotEnv } from "../runtime.js";
import { formatDecision } from "./format.js";

const DEFAULT_WIDTH = 110;
const MIN_WIDTH = 90;
const MAX_WIDTH = 140;

const USAGE = [
  'Ús: npm run provar -- "<situació>" "<resposta>"',
  "  <situació> pot ser un text o l'id d'una situació de content/scenarios (p. ex. soroll-placa).",
].join("\n");

async function main(): Promise<void> {
  const [situacioArg = "", resposta = ""] = process.argv.slice(2);
  if (!situacioArg.trim() || !resposta.trim()) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  loadDotEnv();
  const runtime = await createRuntime(process.env);
  const scenario = runtime.content.situacions.find((s) => s.id === situacioArg.trim());
  const situacio = scenario ? describeScenario(scenario) : situacioArg;

  const result = await runtime.decide({ situacio, resposta });

  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, process.stdout.columns ?? DEFAULT_WIDTH));
  console.log(
    formatDecision(result, {
      situacio,
      resposta,
      ai: runtime.ai,
      indicadors: runtime.content.indicadors,
      timeoutMs: runtime.config.ai.timeoutMs,
      width,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
