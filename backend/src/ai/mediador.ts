/**
- Mediador final de la partida: sintetitza a qui ha beneficiat o perjudicat cada decisió,
- quins equilibris s'han format i què mostren els contrafactuals, sense jutjar.
- Si falla, triga massa o no està configurat, retorna una síntesi neutra de reserva.
 */
import { z } from "zod";
import type { AiMode } from "../config.js";
import type { Profile } from "../content/schemas.js";
import { VEI_PERSONALITZAT_ID } from "../content/veiPersonalitzat.js";
import type { ResumApi } from "../partida.js";
import { neutralizeDelimiters } from "./prompt.js";
import type { LlmMessage, LlmProvider } from "./providers.js";
import { AiTimeoutError, completeWithTimeout, errorMessage } from "./reactions.js";
import { extractJson } from "./schema.js";
import { netejaApostrof } from "./textCatala.js";

const MAX_LENGTH = {
  sintesi: 700,
  titol: 160,
  analisi: 500,
  perspectives: 700,
  contrafactuals: 600,
} as const;

const textField = (max: number) => z.string().trim().min(1).max(max);

export const mediadorOutputSchema = z.object({
  sintesi: textField(MAX_LENGTH.sintesi),
  decisions: z.array(
    z.object({
      torn: z.number().int().positive(),
      titol: textField(MAX_LENGTH.titol),
      analisi: textField(MAX_LENGTH.analisi),
    }),
  ),
  perspectives: textField(MAX_LENGTH.perspectives),
  contrafactuals: textField(MAX_LENGTH.contrafactuals),
});

export type MediadorOutput = z.infer<typeof mediadorOutputSchema>;

export type MediadorResult =
  | { source: "ia"; sortida: MediadorOutput }
  | { source: "reserva"; sortida: MediadorOutput };

type DadesResum = Omit<ResumApi, "mediador">;

export interface MediadorService {
  request(resum: DadesResum, perfils?: readonly Profile[]): Promise<MediadorResult>;
}

function netejaSortidaMediador(sortida: MediadorOutput): MediadorOutput {
  return {
    sintesi: netejaApostrof(sortida.sintesi),
    decisions: sortida.decisions.map((decisio) => ({
      ...decisio,
      titol: netejaApostrof(decisio.titol),
      analisi: netejaApostrof(decisio.analisi),
    })),
    perspectives: netejaApostrof(sortida.perspectives),
    contrafactuals: netejaApostrof(sortida.contrafactuals),
  };
}

function formatSatisfaccio(
  satisfaccio: Record<string, number>,
  profilesById: ReadonlyMap<string, Profile>,
): string {
  return Object.entries(satisfaccio)
    .map(([id, valor]) => `${neutralizeDelimiters(profilesById.get(id)?.nom ?? id)}: ${valor}`)
    .join(", ");
}

export function buildMediadorMessage(resum: DadesResum, profiles: readonly Profile[]): string {
  const profilesById = new Map(profiles.map((p) => [p.id, p]));
  const vei = profilesById.get(VEI_PERSONALITZAT_ID);

  const camiDetall = resum.cami.map((torn) => {
    const triada = torn.opcions.find((o) => o.triada);
    const noTriades = torn.opcions.filter((o) => !o.triada);
    const linies = [
      `Torn ${torn.torn} (${torn.categoria}) · ${neutralizeDelimiters(torn.titol)}`,
      ...(torn.diferit ? [`- Arriba per diferit: ${neutralizeDelimiters(torn.diferit.per)}`] : []),
      `- Opció triada: ${neutralizeDelimiters(triada?.text ?? "(cap)")}`,
      `- Canvi de satisfacció: ${formatSatisfaccio(torn.canvisSatisfaccio, profilesById)}`,
    ];

    for (const op of noTriades) {
      if (!op.branca) continue;
      const approx =
        op.branca.aproximacions.length > 0
          ? ` | matisos: ${op.branca.aproximacions.map(neutralizeDelimiters).join("; ")}`
          : "";
      linies.push(
        `  · Alternativa no triada "${neutralizeDelimiters(op.text)}": convivència ${op.branca.convivencia}, satisfacció [${formatSatisfaccio(op.branca.satisfaccio, profilesById)}]${approx}`,
      );
    }

    return linies.join("\n");
  });

  const resumBloc = [
    ...(vei ? [`Veí addicional: ${neutralizeDelimiters(vei.nom)}.`] : []),
    `Convivència final: ${resum.real.convivencia}`,
    `Satisfacció final per perfil: ${formatSatisfaccio(resum.real.satisfaccio, profilesById)}`,
    "",
    ...camiDetall,
  ].join("\n");

  const contrafactualsBloc = resum.cami
    .flatMap((torn) =>
      torn.opcions
        .filter((o) => !o.triada && o.branca)
        .map(
          (o) =>
            `- Torn ${torn.torn} ("${neutralizeDelimiters(torn.titol)}") → si s'hagués triat "${neutralizeDelimiters(o.text)}": convivència ${o.branca!.convivencia}; satisfacció [${formatSatisfaccio(o.branca!.satisfaccio, profilesById)}]`,
        ),
    )
    .join("\n");

  return [
    "<resum_partida>",
    resumBloc,
    "</resum_partida>",
    "",
    "<contrafactuals>",
    contrafactualsBloc || "(cap alternativa registrada)",
    "</contrafactuals>",
    "",
    "Analitza la partida seguint les regles i respon només amb l'objecte JSON.",
  ].join("\n");
}

export function buildFallbackMediador(resum: DadesResum, profiles: readonly Profile[]): MediadorOutput {
  const profilesById = new Map(profiles.map((p) => [p.id, p]));
  const ordenats = Object.entries(resum.real.satisfaccio).sort((a, b) => b[1] - a[1]);
  const millor = ordenats[0];
  const pitjor = ordenats.at(-1);

  const nomPerfil = (id?: string) => (id ? (profilesById.get(id)?.nom ?? id) : "ningú");

  const sintesi =
    `El mandat tanca amb una convivència de ${resum.real.convivencia} i una satisfacció final de ` +
    `${formatSatisfaccio(resum.real.satisfaccio, profilesById)}. Cada decisió ha reequilibrat ` +
    `interessos diferents sense que tots els usos de la plaça quedin igual de coberts.`;

  const decisions = resum.cami.map((torn) => {
    const triada = torn.opcions.find((o) => o.triada);
    const diferitText = torn.diferit ? ` Aquesta situació venia d'un diferit previ.` : "";
    return {
      torn: torn.torn,
      titol: torn.titol,
      analisi:
        `S'ha optat per «${triada?.text ?? "l'opció seleccionada"}» en l'àmbit de ${torn.categoria}.` +
        `${diferitText} El canvi afecta de manera desigual els indicadors i els perfils del barri.`,
    };
  });

  const perspectives =
    millor && pitjor && millor[0] !== pitjor[0]
      ? `Al tancament, ${nomPerfil(millor[0])} presenta el nivell de satisfacció més alt (${millor[1]}), ` +
        `mentre que ${nomPerfil(pitjor[0])} queda amb el més baix (${pitjor[1]}). Això reflecteix ` +
        `que les necessitats i els horaris de cada perfil no pesen igual davant les mateixes mesures.`
      : `Els perfils mostren una distribució de satisfacció condicionada pels pesos i les ` +
        `conseqüències acumulades de cada decisió al llarg del mandat.`;

  const millorAlternativa = resum.cami
    .flatMap((torn) =>
      torn.opcions
        .filter((o) => !o.triada && o.branca)
        .map((o) => ({
          torn: torn.torn,
          titol: torn.titol,
          opcio: o.text,
          convivencia: o.branca!.convivencia,
        })),
    )
    .sort((a, b) => b.convivencia - a.convivencia)[0];

  const contrafactuals = millorAlternativa
    ? `Si al torn ${millorAlternativa.torn} («${millorAlternativa.titol}») s'hagués triat ` +
      `«${millorAlternativa.opcio}», la convivència projectada hauria estat de ${millorAlternativa.convivencia}, ` +
      `amb un altre repartiment d'impactes entre perfils.`
    : `Les branques alternatives mostren que cada opció hauria alterat l'equilibri final entre ` +
      `convivència, indicadors i satisfacció dels perfils.`;

  return { sintesi, decisions, perspectives, contrafactuals };
}

export function createMediadorService(deps: {
  provider: LlmProvider | null;
  mode: AiMode;
  profiles: readonly Profile[];
  systemPrompt: string;
  timeoutMs: number;
  logger?: { warn(message: string): void };
}): MediadorService {
  const logger = deps.logger ?? console;

  return {
    async request(resum, perfils = deps.profiles) {
      const fallback: MediadorResult = {
        source: "reserva",
        sortida: buildFallbackMediador(resum, perfils),
      };

      if (deps.mode === "reserva" || !deps.provider) return fallback;

      try {
        const messages: LlmMessage[] = [
          { role: "user", content: buildMediadorMessage(resum, perfils) },
        ];
        const raw = await completeWithTimeout(
          deps.provider,
          deps.systemPrompt,
          messages,
          deps.timeoutMs,
        );
        const json = extractJson(raw);
        if (!json.ok) {
          logger.warn(`[ia] mediador: JSON invàlid: ${json.error}`);
          return fallback;
        }
        const parsed = mediadorOutputSchema.safeParse(json.value);
        if (!parsed.success) {
          logger.warn(`[ia] mediador: esquema invàlid: ${z.prettifyError(parsed.error)}`);
          return fallback;
        }
        return { source: "ia", sortida: netejaSortidaMediador(parsed.data) };
      } catch (error) {
        const motiu = error instanceof AiTimeoutError ? "temps esgotat" : "error del proveïdor";
        logger.warn(`[ia] mediador: ${motiu}: ${errorMessage(error)}`);
        return fallback;
      }
    },
  };
}
