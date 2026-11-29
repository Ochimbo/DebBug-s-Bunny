/**
 * Prova el nucli del joc des del terminal, sense app:
 *   npm run provar -- --opcions <id de situació> [--ia]
 *   npm run provar -- "<situació o id de situació>" "<resposta>"
 */
import { scenarioIdFor } from "../content/library.js";
import { IMPACT_INDICATOR_IDS } from "../content/schemas.js";
import { describeScenario } from "../decision.js";
import type { DecisioPartida } from "../partida.js";
import { createRuntime, loadDotEnv } from "../runtime.js";
import { netejaTextLliure } from "../app.js";
import { formatDecision, renderTable, signed } from "./format.js";

const DEFAULT_WIDTH = 110;
const MIN_WIDTH = 90;
const MAX_WIDTH = 140;

const USAGE = [
  "Compara les opcions d'una situació amb el motor del joc",
  "  npm run provar -- --opcions 2 [--ia]",
  '  npm run provar -- --lliure 2 "<proposta>"   (analitza una proposta lliure amb la IA i la juga)',
  "  Pots indicar 2 o situacio-2. Afegeix --ia per veure les reaccions generades.",
  "",
  "Simula una idea (💡 Prova la teva idea) amb la IA",
  '  npm run provar -- --simular "<problema>" "<solució>"',
  "",
  "Prova una resposta lliure al terminal",
  '  npm run provar -- "<situació o id>" "<resposta>"',
].join("\n");

const canvi = (abans: number, despres: number): string =>
  `${despres} (${signed(despres - abans)})`;

async function comparaOpcions(situacio: number, ambIa: boolean, width: number): Promise<void> {
  loadDotEnv();
  const runtime = await createRuntime({ ...process.env, AI_MODE: ambIa ? "ia" : "reserva" }, situacio);
  const { content, arbre, partida } = runtime;
  const scenario = content.situacions.find((s) => s.id === scenarioIdFor(situacio))!;
  const descripcio = describeScenario(scenario);
  const fitxa = arbre.situacions.find((s) => s.situacio === situacio)!;
  const inici = partida.estat({ llavor: 0, historial: [] }).partida;
  const decisions: DecisioPartida[] = [];

  for (const opcio of scenario.opcions) {
    const decisio = await partida.decidir(inici, scenario.id, { opcioId: opcio.id });
    if ("invalidacio" in decisio) throw new Error("Una opció de la biblioteca no pot quedar invalidada.");
    decisions.push(decisio);
  }

  const rows = IMPACT_INDICATOR_IDS.map((id) => [
    content.indicadors.find((i) => i.id === id)?.nom ?? id,
    ...decisions.map((d) => canvi(d.indicadors.abans[id], d.indicadors.despres[id])),
  ]);
  rows.push([
    "Convivència",
    ...decisions.map((d) => canvi(d.convivencia.abans.valor, d.convivencia.despres.valor)),
  ]);
  for (const perfil of content.perfils) {
    rows.push([
      `Satisfacció · ${perfil.nom}`,
      ...decisions.map(({ reaccions }) => {
        const { abans, despres } = reaccions.find((r) => r.perfil === perfil.id)!.satisfaccio;
        return canvi(abans, despres);
      }),
    ]);
  }

  console.log(descripcio);
  console.log(`\nPrimer torn · ${ambIa ? "IA activada" : "mode de reserva"} · valor i canvi respecte a l'inici\n`);
  console.log(renderTable(
    ["Indicador o perfil", ...scenario.opcions.map((o) => o.id.toUpperCase())],
    [24, ...decisions.map(() => 12)],
    rows,
  ));

  for (const [index, opcio] of scenario.opcions.entries()) {
    const resultat = decisions[index]!;
    const id = opcio.id.toUpperCase();
    console.log(`\n${id}. ${opcio.text}`);
    for (const regla of resultat.regles) console.log(`  Regla aplicada · ${regla}`);
    for (const diferit of fitxa.opcions[id]!.diferits) {
      const torn = 1 + diferit.despres;
      if (torn > runtime.torns) continue;
      const desti = content.situacions.find((s) => s.id === scenarioIdFor(diferit.situacio))!;
      const condicio = diferit.si ? ", subjecte a una condició" : "";
      console.log(`  Diferit previst per al torn ${torn}${condicio} · ${desti.titol}`);
      console.log(`  ${diferit.per}`);
    }
    if (resultat.seguent?.diferit) {
      console.log(`  El diferit s'activa al torn ${resultat.seguent.torn}.`);
    }
    if (ambIa) {
      console.log(formatDecision(resultat, {
        situacio: descripcio,
        resposta: opcio.text,
        ai: runtime.ai,
        indicadors: content.indicadors,
        timeoutMs: runtime.config.ai.timeoutMs,
        width,
      }));
    }
  }
}

/** `--lliure`: analitza una proposta lliure i la juga com a primer torn de la situació. */
async function provaLliure(situacio: number, text: string, width: number): Promise<void> {
  loadDotEnv();
  const runtime = await createRuntime(process.env, situacio);
  const { content, partida } = runtime;
  const scenario = content.situacions.find((s) => s.id === scenarioIdFor(situacio))!;
  const inici = partida.estat({ llavor: 0, historial: [] }).partida;
  const net = netejaTextLliure(text);

  console.log(`PROPOSTA LLIURE · ${scenario.titol}\n«${net}»\n`);
  let result: Awaited<ReturnType<typeof partida.decidir>>;
  try {
    result = await partida.decidir(inici, scenario.id, { freeText: net });
  } catch (error) {
    console.log(`No s'ha jugat: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  if ("invalidacio" in result) {
    console.log("PROPOSTA INVALIDADA (no es juga el torn, no queda a l'historial):");
    console.log(JSON.stringify({ invalidacio: result.invalidacio, propostes: result.partida.propostes }, null, 2));
    return;
  }
  const guardada = result.partida.historial.at(-1)?.proposta;
  console.log("OPCIÓ GENERADA (JSON):");
  console.log(JSON.stringify({ ...guardada, ...result.proposta }, null, 2));
  console.log("");
  console.log(
    formatDecision(result, {
      situacio: describeScenario(scenario),
      resposta: guardada?.text ?? net,
      ai: runtime.ai,
      indicadors: content.indicadors,
      timeoutMs: runtime.config.ai.timeoutMs,
      width,
    }),
  );
}

/** `--simular`: «💡 Prova la teva idea» amb un problema i una solució (sempre activat al terminal). */
async function provaSimulador(problema: string, solucio: string, width: number): Promise<void> {
  loadDotEnv();
  const runtime = await createRuntime({ ...process.env, FEATURE_SIMULADOR: "1" });
  const { content, simulador } = runtime;
  const p = netejaTextLliure(problema);
  const s = netejaTextLliure(solucio);
  console.log(`SIMULADOR · «${p}»\n→ «${s}»\n`);
  let result: Awaited<ReturnType<typeof simulador.simula>>;
  try {
    result = await simulador.simula({ problema: p, solucio: s });
  } catch (error) {
    console.log(`No s'ha simulat: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  if ("invalidacio" in result) {
    console.log("IDEA INVALIDADA (el mateix pop-up que la proposta lliure):");
    console.log(JSON.stringify(result.invalidacio, null, 2));
    return;
  }
  console.log("SITUACIÓ I OPCIÓ GENERADES (JSON):");
  console.log(JSON.stringify({ situacio: result.situacio, proposta: result.proposta }, null, 2));
  console.log("");
  console.log(
    formatDecision(result, {
      situacio: `${result.situacio.titol}. ${result.situacio.context}`,
      resposta: result.proposta.text,
      ai: runtime.ai,
      indicadors: content.indicadors,
      timeoutMs: runtime.config.ai.timeoutMs,
      width,
    }),
  );
}

async function main(): Promise<void> {
  const [situacioArg = "", resposta = "", ...opcions] = process.argv.slice(2);
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, process.stdout.columns ?? DEFAULT_WIDTH));
  if (situacioArg === "--help") {
    console.log(USAGE);
    return;
  }
  if (situacioArg === "--simular") {
    if (!resposta.trim() || opcions.length !== 1 || !opcions[0]?.trim()) throw new Error(USAGE);
    await provaSimulador(resposta, opcions[0], width);
    return;
  }
  if (situacioArg === "--lliure") {
    const match = /^(?:situacio-)?([1-9]\d*)$/.exec(resposta);
    const situacio = Number(match?.[1]);
    if (!Number.isSafeInteger(situacio) || opcions.length !== 1 || !opcions[0]?.trim()) throw new Error(USAGE);
    await provaLliure(situacio, opcions[0], width);
    return;
  }
  if (situacioArg === "--opcions") {
    const match = /^(?:situacio-)?([1-9]\d*)$/.exec(resposta);
    const situacio = Number(match?.[1]);
    if (!Number.isSafeInteger(situacio) || opcions.length > 1 || (opcions.length === 1 && opcions[0] !== "--ia")) {
      throw new Error(USAGE);
    }
    await comparaOpcions(situacio, opcions[0] === "--ia", width);
    return;
  }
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
