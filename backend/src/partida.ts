/**
 * Partida amb l'arbre de decisions. L'app guarda `{ llavor, historial }` i l'envia a cada petició;
 * el backend reconstrueix la partida (és determinista) i hi afegeix la decisió nova.
 * Els ids que fa servir l'API són els del joc («situacio-2», «a»); el motor treballa amb els de la
 * biblioteca (2, «A»).
 */
import { randomInt } from "node:crypto";
import type { IntroResult, IntroService } from "./ai/introduccio.js";
import type { MediadorResult, MediadorService } from "./ai/mediador.js";
import type { ReactionsService } from "./ai/reactions.js";
import { libraryIdFor, scenarioIdFor } from "./content/library.js";
import type { GameContent, Scenario } from "./content/schemas.js";
import { buildReactions, describeScenario, type DecisionResult } from "./decision.js";
import {
  ArbreError,
  contrafactuals,
  reprodueix,
  type ArribadaDiferida,
  type Base,
  type Partida,
  type Seguent,
  type Simulacio,
} from "./engine/arbre.js";

const MAX_LLAVOR = 2 ** 31;

export class PartidaError extends Error {
  constructor(
    readonly status: 400 | 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = "PartidaError";
  }
}

export interface JugadaApi {
  situacioId: string;
  opcioId: string;
  ajustos: Record<string, number>;
}

export interface PartidaApi {
  llavor: number;
  historial: JugadaApi[];
}

export interface DiferitApi {
  /** Per què arriba aquesta situació (frase `per` de l'arbre). */
  per: string;
  origen: { torn: number; situacioId: string; titol: string; opcio: string };
}

export interface SeguentApi {
  torn: number;
  torns: number;
  situacioId: string;
  diferit?: DiferitApi;
}

export interface EstatPartidaApi {
  partida: PartidaApi;
  seguent: SeguentApi | null;
}

export interface DecisioPartida extends DecisionResult {
  /** Frases `per` de les regles de context que s'han activat («Per què ha passat això»). */
  regles: string[];
  /** Si aquesta situació havia arribat per una decisió antiga. */
  diferit?: DiferitApi;
  partida: PartidaApi;
  seguent: SeguentApi | null;
}

export interface OpcioCami {
  opcioId: string;
  text: string;
  triada: boolean;
  /** Què hauria passat amb aquesta opció (només les no triades). */
  branca?: { convivencia: number; satisfaccio: Record<string, number>; aproximacions: string[] };
}

export interface ResumApi {
  real: { convivencia: number; satisfaccio: Record<string, number> };
  cami: Array<{
    torn: number;
    situacioId: string;
    titol: string;
    categoria: string;
    diferit?: DiferitApi;
    opcions: OpcioCami[];
  }>;
  mediador: MediadorResult;
}

export interface PartidaService {
  estat(partida?: PartidaApi): EstatPartidaApi;
  decidir(partida: PartidaApi, situacioId: string, opcioId: string): Promise<DecisioPartida>;
  introduccio(partida: PartidaApi): Promise<IntroResult & { situacioId: string }>;
  resum(partida: PartidaApi): Promise<ResumApi>;
}

export function createPartidaService(deps: {
  content: GameContent;
  base: Base;
  reactions: ReactionsService;
  intro: IntroService;
  mediador: MediadorService;
  novaLlavor?: () => number;
}): PartidaService {
  const { content, base } = deps;
  const novaLlavor = deps.novaLlavor ?? (() => randomInt(MAX_LLAVOR));
  const torns = base.arbre.mandat.torns;
  const scenarios = new Map(content.situacions.map((s) => [s.id, s]));

  const scenarioFor = (libraryId: number): Scenario => {
    const scenario = scenarios.get(scenarioIdFor(libraryId));
    if (!scenario) throw new PartidaError(400, `La situació ${libraryId} no és al joc.`);
    return scenario;
  };
  const optionText = (scenario: Scenario, opcio: string): string =>
    scenario.opcions.find((o) => o.id === opcio.toLowerCase())?.text ?? opcio;

  const toEngine = (partida: PartidaApi): Partida => ({
    llavor: partida.llavor,
    historial: partida.historial.map((j, i) => {
      const situacio = libraryIdFor(j.situacioId);
      if (situacio === undefined) {
        throw new PartidaError(400, `Torn ${i + 1}: «${j.situacioId}» no és una situació.`);
      }
      return { situacio, opcio: j.opcioId.toUpperCase(), ajustos: j.ajustos };
    }),
  });

  const replay = (partida: Partida): Simulacio => {
    try {
      return reprodueix(base, partida);
    } catch (error) {
      if (error instanceof ArbreError) throw new PartidaError(400, error.message);
      throw error;
    }
  };

  const diferitApi = ({ per, origen }: ArribadaDiferida): DiferitApi => {
    const scenario = scenarioFor(origen.situacio);
    return {
      per,
      origen: {
        torn: origen.torn,
        situacioId: scenario.id,
        titol: scenario.titol,
        opcio: optionText(scenario, origen.opcio),
      },
    };
  };

  const seguentApi = (seguent: Seguent | null): SeguentApi | null =>
    seguent && {
      torn: seguent.torn,
      torns,
      situacioId: scenarioIdFor(seguent.situacio),
      ...(seguent.diferit ? { diferit: diferitApi(seguent.diferit) } : {}),
    };

  return {
    estat(partida) {
      const actual = partida ?? { llavor: novaLlavor(), historial: [] };
      return { partida: actual, seguent: seguentApi(replay(toEngine(actual)).seguent) };
    },

    async decidir(partida, situacioId, opcioId) {
      const engine = toEngine(partida);
      const { seguent } = replay(engine);
      if (!seguent) throw new PartidaError(409, "La partida ja s'ha acabat.");
      if (libraryIdFor(situacioId) !== seguent.situacio) {
        throw new PartidaError(409, `Ara toca la situació «${scenarioIdFor(seguent.situacio)}».`);
      }
      const scenario = scenarioFor(seguent.situacio);
      const option = scenario.opcions.find((o) => o.id === opcioId);
      if (!option) throw new PartidaError(404, `La situació «${situacioId}» no té l'opció «${opcioId}».`);
      const opcio = option.id.toUpperCase();

      // Els impactes i les regles no depenen dels ajustos de la IA: es calculen abans de cridar-la.
      const previsio = replay({
        ...engine,
        historial: [...engine.historial, { situacio: seguent.situacio, opcio, ajustos: {} }],
      }).torns.at(-1)!;
      const ai = await deps.reactions.request({
        situacio: describeScenario(scenario),
        resposta: option.text,
        context: { impactes: previsio.impactes, motius: previsio.regles.map((r) => r.per) },
      });
      const ajustos =
        ai.source === "ia" ? Object.fromEntries(ai.sortida.reaccions.map((r) => [r.perfil, r.ajust])) : {};

      const nova: PartidaApi = {
        llavor: partida.llavor,
        historial: [...partida.historial, { situacioId: scenario.id, opcioId: option.id, ajustos }],
      };
      const sim = replay(toEngine(nova));
      const torn = sim.torns.at(-1)!;
      const { resultat } = torn;

      return {
        source: ai.source,
        ...(ai.source === "reserva" ? { motiuReserva: ai.motiu } : {}),
        interpretacio: ai.sortida.interpretacio,
        // Les opcions són de la biblioteca: sempre compten.
        valida: true,
        consequencia: ai.sortida.consequencia,
        impactes: resultat.impactes,
        reaccions: buildReactions(content.perfils, resultat.satisfaccio, ai.sortida),
        indicadors: resultat.indicadors,
        convivencia: resultat.convivencia,
        estat: resultat.estat,
        regles: torn.regles.map((r) => r.per),
        ...(torn.diferit ? { diferit: diferitApi(torn.diferit) } : {}),
        partida: nova,
        seguent: seguentApi(sim.seguent),
      };
    },

    async introduccio(partida) {
      const { seguent } = replay(toEngine(partida));
      if (!seguent?.diferit) {
        throw new PartidaError(409, "La situació que toca no ve de cap decisió anterior.");
      }
      const origen = scenarioFor(seguent.diferit.origen.situacio);
      const scenario = scenarioFor(seguent.situacio);
      const result = await deps.intro.request({
        decisioAnterior: `${origen.titol}: ${optionText(origen, seguent.diferit.origen.opcio)}`,
        per: seguent.diferit.per,
        situacio: describeScenario(scenario),
      });
      return { ...result, situacioId: scenario.id };
    },

    async resum(partida) {
      const engine = toEngine(partida);
      const sim = replay(engine);
      if (sim.seguent) throw new PartidaError(409, "La partida encara no s'ha acabat.");
      const cf = contrafactuals(base, engine);
      const ambTitol = (motiu: string) =>
        motiu.replace(/situació (\d+)/, (_, id: string) => `situació «${scenarioFor(Number(id)).titol}»`);

      const baseResum: Omit<ResumApi, "mediador"> = {
        real: cf.real,
        cami: sim.torns.map((t) => {
          const scenario = scenarioFor(t.situacio);
          return {
            torn: t.torn,
            situacioId: scenario.id,
            titol: scenario.titol,
            categoria: scenario.categoria,
            ...(t.diferit ? { diferit: diferitApi(t.diferit) } : {}),
            opcions: scenario.opcions.map((o): OpcioCami => {
              const branca = cf.branques.find((b) => b.torn === t.torn && b.opcio === o.id.toUpperCase());
              return {
                opcioId: o.id,
                text: o.text,
                triada: o.id.toUpperCase() === t.opcio,
                ...(branca
                  ? {
                      branca: {
                        convivencia: branca.convivencia,
                        satisfaccio: branca.satisfaccio,
                        aproximacions: branca.aproximacions.map(ambTitol),
                      },
                    }
                  : {}),
              };
            }),
          };
        }),
      };

      const mediador = await deps.mediador.request(baseResum as ResumApi);
      return { ...baseResum, mediador };
    },
  };
}