/** Format de text per a terminal de la sortida de `npm run provar`. */
import type { FallbackReason } from "../ai/reactions.js";
import type { Indicator } from "../content/schemas.js";
import type { DecisionResult } from "../decision.js";
import { UNHAPPY_THRESHOLD } from "../engine/constants.js";
import type { Convivencia } from "../engine/index.js";
import type { AiStatus } from "../runtime.js";

const length = (text: string): number => [...text].length;
const pad = (text: string, width: number): string => text + " ".repeat(Math.max(0, width - length(text)));

/** Talla el text en línies de com a molt `width` caràcters, respectant paraules i salts de línia. */
export function wrapText(text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      let rest = word;
      while (length(rest) > width) {
        if (line) lines.push(line);
        line = "";
        lines.push([...rest].slice(0, width).join(""));
        rest = [...rest].slice(width).join("");
      }
      if (!rest) continue;
      const candidate = line ? `${line} ${rest}` : rest;
      if (length(candidate) <= width) {
        line = candidate;
      } else {
        lines.push(line);
        line = rest;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Taula amb vores; el text de cada cel·la s'ajusta a l'amplada de la seva columna. */
export function renderTable(headers: string[], widths: number[], rows: string[][]): string {
  const border = (left: string, middle: string, right: string): string =>
    left + widths.map((w) => "─".repeat(w + 2)).join(middle) + right;
  const renderRow = (cells: string[]): string[] => {
    const wrapped = widths.map((w, i) => wrapText(cells[i] ?? "", w));
    const height = Math.max(...wrapped.map((c) => c.length));
    return Array.from(
      { length: height },
      (_, line) => `│ ${wrapped.map((c, i) => pad(c[line] ?? "", widths[i]!)).join(" │ ")} │`,
    );
  };
  return [
    border("┌", "┬", "┐"),
    ...renderRow(headers),
    border("├", "┼", "┤"),
    ...rows.flatMap((row, i) => [
      ...renderRow(row),
      ...(i < rows.length - 1 ? [border("├", "┼", "┤")] : []),
    ]),
    border("└", "┴", "┘"),
  ].join("\n");
}

export const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));
const decimal = (n: number): string => n.toLocaleString("ca-ES", { maximumFractionDigits: 1 });

const FALLBACK_REASONS: Record<FallbackReason, (timeoutMs: number) => string> = {
  "mode-reserva": () => "AI_MODE=reserva a backend/.env",
  "sense-proveidor": () => "no hi ha cap proveïdor configurat (AI_PROVIDER és buit a backend/.env)",
  "temps-esgotat": (ms) => `la IA ha trigat més de ${ms / 1000} s`,
  "error-proveidor": () => "el proveïdor ha donat error (en tens el detall a dalt)",
  "ia-saturada": () => "la IA va saturada (429), també amb la segona clau si n'hi ha",
  "json-invalid": () => "la IA ha tornat un JSON invàlid dues vegades",
};

export interface FormatContext {
  situacio: string;
  resposta: string;
  ai: AiStatus;
  indicadors: readonly Indicator[];
  timeoutMs: number;
  width: number;
}

function describeConvivencia({ abans, despres }: { abans: Convivencia; despres: Convivencia }): string[] {
  const descontents =
    despres.perfilsDescontents === 1 ? "1 perfil" : `${despres.perfilsDescontents} perfils`;
  return [
    `  ${abans.valor} → ${despres.valor} (${signed(despres.valor - abans.valor)})`,
    `  Mitjana de satisfacció ${decimal(despres.mitjana)} · desigualtat -${decimal(despres.penalitzacioDesviacio)} ` +
      `(desviació ${decimal(despres.desviacio)}) · ${descontents} per sota de ${UNHAPPY_THRESHOLD} ` +
      `(-${despres.penalitzacioDescontents})`,
  ];
}

export function formatDecision(result: DecisionResult, ctx: FormatContext): string {
  const font =
    result.source === "ia"
      ? `IA (${ctx.ai.provider} · ${ctx.ai.model})`
      : `RESPOSTA DE RESERVA: ${FALLBACK_REASONS[result.motiuReserva ?? "error-proveidor"](ctx.timeoutMs)}`;
  const indent = (lines: string[]): string[] => lines.map((l) => `  ${l}`);

  // Perfil i satisfacció tenen amplada fixa; opinió i motiu es reparteixen la resta.
  const fixed = [22, 17];
  const borders = 13;
  const free = ctx.width - fixed.reduce((a, b) => a + b, 0) - borders;
  const widths = [...fixed, Math.ceil(free * 0.6), Math.floor(free * 0.4)];
  const reactions = renderTable(
    ["Perfil", "Satisfacció", "Opinió", "Motiu"],
    widths,
    result.reaccions.map((r) => [
      `${r.nom}\n${r.rol}`,
      `${r.satisfaccio.abans} → ${r.satisfaccio.despres} (${signed(r.satisfaccio.canvi)})\n` +
        `pesos ${signed(r.satisfaccio.perPesos)}, IA ${signed(r.satisfaccio.perAjust)}`,
      `«${r.opinio}»`,
      r.motiu,
    ]),
  );

  const indicatorName = (id: string): string => ctx.indicadors.find((i) => i.id === id)?.nom ?? id;
  const indicators = renderTable(
    ["Indicador", "Abans", "Després", "Canvi"],
    [16, 6, 7, 6],
    Object.entries(result.indicadors.despres).map(([id, despres]) => {
      const abans = result.indicadors.abans[id as keyof typeof result.indicadors.abans];
      return [indicatorName(id), String(abans), String(despres), signed(despres - abans)];
    }),
  );

  return [
    "LA PLAÇA · prova del nucli del joc",
    "",
    ...wrapText(`Situació: ${ctx.situacio}`, ctx.width),
    ...wrapText(`Resposta: «${ctx.resposta}»`, ctx.width),
    ...wrapText(`Font: ${font}`, ctx.width),
    ...wrapText(`Interpretació: ${result.interpretacio}`, ctx.width),
    `Vàlida: ${result.valida ? "sí" : "no (els impactes i els ajustos no compten)"}`,
    "",
    "QUÈ PASSA A LA PLAÇA",
    ...indent(wrapText(result.consequencia, ctx.width - 2)),
    "",
    "REACCIONS",
    reactions,
    "",
    "INDICADORS",
    indicators,
    "",
    "CONVIVÈNCIA",
    ...describeConvivencia(result.convivencia),
  ].join("\n");
}
