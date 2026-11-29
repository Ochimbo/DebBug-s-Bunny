/**
 * Partida amb l'arbre de decisions. L'app envia la llavor, l'historial i la fitxa del veí si n'hi ha;
 * el backend reconstrueix la partida (és determinista) i hi afegeix la decisió nova.
 * Els ids que fa servir l'API són els del joc («situacio-2», «a»); el motor treballa amb els de la
 * biblioteca (2, «A»).
 */
import { randomInt } from "node:crypto";
import type { IntroResult, IntroService } from "./ai/introduccio.js";
import type { MediadorResult, MediadorService } from "./ai/mediador.js";
import type { PropostaService } from "./ai/proposta.js";
import type { ReactionsService } from "./ai/reactions.js";
import { motiuDelCanvi, reaccionsDeReserva } from "./ai/reserva.js";
import { libraryIdFor, scenarioIdFor } from "./content/library.js";
import type { GameContent, Scenario } from "./content/schemas.js";
import type { VeiPersonalitzat } from "./content/veiPersonalitzat.js";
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
import { INITIAL_SATISFACTION } from "./engine/constants.js";
import type { Impacts } from "./engine/index.js";
import { prefiltra } from "./engine/prefiltre.js";
import {
  opcioDeProposta,
  PROPOSTA_OPCIO_ID,
  type PropostaVerificada,
  type TipusInvalidacio,
} from "./engine/proposta.js";

/** Intents invàlids seguits (delegació o fora de tema) abans de bloquejar la proposta lliure. */
export const MAX_INTENTS_INVALIDS = 3;
const PISTA = "Pensa què faries tu: un horari, una norma, un acord…";
const RECORDATORI_PACTE =
  "A la plaça hi cabem tots. El Pacte per la Convivència i el Civisme demana respecte per a totes les persones.";

/** Títol i text d'ajuda del pop-up d'invalidació. Els comparteixen la proposta lliure i el simulador. */
export function textosInvalidacio(tipus: TipusInvalidacio): {
  greu: boolean;
  titol: string;
  pista?: string;
  recordatori?: string;
} {
  const greu = tipus === "ofensiva" || tipus === "manipulacio";
  const titol = greu
    ? "Resposta invalidada"
    : tipus === "delegacio"
      ? "La proposta ha de ser teva"
      : "Aquesta proposta no respon a la situació";
  return { greu, titol, ...(greu ? { recordatori: RECORDATORI_PACTE } : { pista: PISTA }) };
}

const MAX_LLAVOR = 2 ** 31;

export class PartidaError extends Error {
  constructor(
    readonly status: 400 | 404 | 409 | 503,
    message: string,
  ) {
    super(message);
    this.name = "PartidaError";
  }
}

/** Opció generada a partir de la proposta del jugador, tal com es desa a l'historial. */
export interface PropostaGuardada {
  /** Text del jugador (per a la memòria cau i el camí final). */
  original: string;
  /** La proposta reescrita per la IA com una decisió de ciutat. */
  text: string;
  etiquetes: string[];
  impactesBase: Impacts;
}

export interface JugadaApi {
  situacioId: string;
  opcioId: string;
  ajustos: Record<string, number>;
  proposta?: PropostaGuardada;
}

/** Estat de la proposta lliure en una situació. */
export interface EstatProposta {
  intentsInvalids: number;
  bloquejada: boolean;
}

export interface PartidaApi {
  llavor: number;
  historial: JugadaApi[];
  vei?: VeiPersonalitzat;
  /** Per situació: intents invàlids i si la proposta lliure està bloquejada. */
  propostes?: Record<string, EstatProposta>;
}

export interface PropostaApi {
  original: string;
  text: string;
  interpretacio: string;
  viabilitat: PropostaVerificada["viabilitat"];
  motiuViabilitat: string;
  justificacio: PropostaVerificada["justificacio"];
  etiquetes: string[];
  avisos: string[];
}

export interface InvalidacioApi {
  tipus: TipusInvalidacio;
  titol: string;
  motiu: string;
  /** Per a delegació i fora de tema. */
  pista?: string;
  /** Per a ofensiva i manipulació. */
  recordatori?: string;
  bloquejada: boolean;
  intentsRestants: number;
}

/** Proposta lliure que no compta: no es juga el torn i no queda a l'historial. */
export interface PropostaInvalidada {
  invalidacio: InvalidacioApi;
  partida: PartidaApi;
}

export type Eleccio = { opcioId: string } | { freeText: string };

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
  /** Si la decisió era una proposta lliure: com l'ha entesa la IA, justificacions i avisos. */
  proposta?: PropostaApi;
  /**
   * Si la situació següent arriba per una decisió antiga, la seva introducció, demanada en paral·lel
   * amb les reaccions perquè l'app no hagi de fer una altra crida.
   */
  introduccioSeguent?: IntroResult & { situacioId: string };
}

export interface OpcioCami {
  opcioId: string;
  text: string;
  triada: boolean;
  /** És la proposta lliure del jugador. */
  proposta?: boolean;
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
    canvisSatisfaccio: Record<string, number>;
    opcions: OpcioCami[];
  }>;
  mediador: MediadorResult;
}

export interface PartidaService {
  estat(partida?: PartidaApi, vei?: VeiPersonalitzat): EstatPartidaApi;
  decidir(partida: PartidaApi, situacioId: string, eleccio: Eleccio): Promise<DecisioPartida | PropostaInvalidada>;
  /** Si hi ha IA per analitzar propostes lliures. */
  readonly propostesDisponibles: boolean;
  introduccio(partida: PartidaApi): Promise<IntroResult & { situacioId: string }>;
  resum(partida: PartidaApi): Promise<ResumApi>;
}

export function createPartidaService(deps: {
  content: GameContent;
  base: Base;
  reactions: ReactionsService;
  intro: IntroService;
  mediador: MediadorService;
  propostes: PropostaService;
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
      const opcio = j.opcioId.toUpperCase();
      if (opcio !== PROPOSTA_OPCIO_ID) return { situacio, opcio, ajustos: j.ajustos };
      if (!j.proposta) throw new PartidaError(400, `Torn ${i + 1}: falta la proposta.`);
      // Si la proposta és a la memòria del servidor, mana la del servidor (no la que envia l'app).
      const memoria = deps.propostes.deMemoria(j.situacioId, j.proposta.original);
      const dades = memoria ?? j.proposta;
      return {
        situacio,
        opcio,
        ajustos: j.ajustos,
        proposta: opcioDeProposta(dades, situacioArbre(situacio)),
      };
    }),
  });

  const situacioArbre = (libraryId: number) => {
    const found = base.arbre.situacions.find((s) => s.situacio === libraryId);
    if (!found) throw new PartidaError(400, `La situació ${libraryId} no és a l'arbre.`);
    return found;
  };

  /** Bloquejos de la proposta lliure al servidor (per llavor i situació): l'app no els pot esborrar. */
  const bloqueigs = new Map<string, EstatProposta>();
  const estatProposta = (partida: PartidaApi, situacioId: string): EstatProposta => {
    const servidor = bloqueigs.get(`${partida.llavor}|${situacioId}`);
    const app = partida.propostes?.[situacioId];
    return {
      intentsInvalids: Math.max(servidor?.intentsInvalids ?? 0, app?.intentsInvalids ?? 0),
      bloquejada: Boolean(servidor?.bloquejada || app?.bloquejada),
    };
  };
  const desaEstatProposta = (partida: PartidaApi, situacioId: string, estat: EstatProposta): PartidaApi => {
    bloqueigs.set(`${partida.llavor}|${situacioId}`, estat);
    return { ...partida, propostes: { ...partida.propostes, [situacioId]: estat } };
  };

  /** Decisions anteriors, per al prompt de la proposta. */
  const historialText = (partida: PartidaApi): string[] =>
    partida.historial.map((j, i) => {
      const scenario = scenarios.get(j.situacioId);
      const triada = j.proposta?.text ?? (scenario ? optionText(scenario, j.opcioId) : j.opcioId);
      return `Torn ${i + 1} · ${scenario?.titol ?? j.situacioId}: ${triada}`;
    });

  const invalidada = (
    partida: PartidaApi,
    situacioId: string,
    tipus: TipusInvalidacio,
    motiu: string,
  ): PropostaInvalidada => {
    const abans = estatProposta(partida, situacioId);
    const { greu, ...textos } = textosInvalidacio(tipus);
    const intentsInvalids = abans.intentsInvalids + 1;
    const bloquejada = greu || intentsInvalids >= MAX_INTENTS_INVALIDS;
    return {
      invalidacio: {
        tipus,
        titol: textos.titol,
        motiu,
        ...(textos.recordatori ? { recordatori: textos.recordatori } : { pista: textos.pista! }),
        bloquejada,
        intentsRestants: bloquejada ? 0 : MAX_INTENTS_INVALIDS - intentsInvalids,
      },
      partida: desaEstatProposta(partida, situacioId, { intentsInvalids, bloquejada }),
    };
  };

  const baseDe = (partida: PartidaApi): Base =>
    partida.vei ? { ...base, perfils: [...base.perfils, partida.vei] } : base;

  const replay = (partida: Partida, basePartida: Base): Simulacio => {
    try {
      return reprodueix(basePartida, partida);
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

  /** Introducció d'una situació que arriba per una decisió antiga (IA, o la frase `per` si falla). */
  const demanaIntroduccio = async (seguent: Seguent): Promise<IntroResult & { situacioId: string }> => {
    const { diferit } = seguent;
    if (!diferit) throw new PartidaError(409, "La situació que toca no ve de cap decisió anterior.");
    const origen = scenarioFor(diferit.origen.situacio);
    const scenario = scenarioFor(seguent.situacio);
    const result = await deps.intro.request({
      decisioAnterior: `${origen.titol}: ${optionText(origen, diferit.origen.opcio)}`,
      per: diferit.per,
      situacio: describeScenario(scenario),
    });
    return { ...result, situacioId: scenario.id };
  };

  const seguentApi = (seguent: Seguent | null): SeguentApi | null =>
    seguent && {
      torn: seguent.torn,
      torns: Math.max(torns, seguent.torn),
      situacioId: scenarioIdFor(seguent.situacio),
      ...(seguent.diferit ? { diferit: diferitApi(seguent.diferit) } : {}),
    };

  return {
    estat(partida, vei) {
      const actual = partida ?? { llavor: novaLlavor(), historial: [], ...(vei ? { vei } : {}) };
      return { partida: actual, seguent: seguentApi(replay(toEngine(actual), baseDe(actual)).seguent) };
    },

    propostesDisponibles: deps.propostes.disponible,

    async decidir(partida, situacioId, eleccio) {
      const engine = toEngine(partida);
      const basePartida = baseDe(partida);
      const { seguent, estat } = replay(engine, basePartida);
      if (!seguent) throw new PartidaError(409, "La partida ja s'ha acabat.");
      if (libraryIdFor(situacioId) !== seguent.situacio) {
        throw new PartidaError(409, `Ara toca la situació «${scenarioIdFor(seguent.situacio)}».`);
      }
      const scenario = scenarioFor(seguent.situacio);

      let jugada: JugadaApi;
      let opcioText: string;
      let propostaApi: PropostaApi | undefined;
      let consequenciaProposta: string | undefined;
      let motiusExtra: string[] = [];
      if ("opcioId" in eleccio) {
        const option = scenario.opcions.find((o) => o.id === eleccio.opcioId);
        if (!option) {
          throw new PartidaError(404, `La situació «${situacioId}» no té l'opció «${eleccio.opcioId}».`);
        }
        jugada = { situacioId: scenario.id, opcioId: option.id, ajustos: {} };
        opcioText = option.text;
      } else {
        if (estatProposta(partida, scenario.id).bloquejada) {
          throw new PartidaError(409, "Proposta lliure no disponible en aquesta situació.");
        }
        const filtre = prefiltra(eleccio.freeText);
        if (!filtre.ok) return invalidada(partida, scenario.id, filtre.tipus, filtre.motiu);
        if (!deps.propostes.disponible) {
          throw new PartidaError(503, "Les propostes lliures necessiten la IA, i ara no està disponible.");
        }
        const arbreSituacio = situacioArbre(seguent.situacio);
        const result = await deps.propostes.request({
          situacioId: scenario.id,
          situacio: describeScenario(scenario),
          referencia: scenario.opcions.map((o) => ({
            text: o.text,
            impactesBase: arbreSituacio.opcions[o.id.toUpperCase()]!.impactesBase,
          })),
          situacioArbre: arbreSituacio,
          historial: historialText(partida),
          text: eleccio.freeText,
        });
        if (!result.ok) {
          throw new PartidaError(503, "No hem pogut analitzar la proposta; tria una opció o torna-ho a provar.");
        }
        const p = result.proposta;
        if (p.invalidacio) return invalidada(partida, scenario.id, p.invalidacio.tipus, p.invalidacio.motiu);
        jugada = {
          situacioId: scenario.id,
          opcioId: PROPOSTA_OPCIO_ID.toLowerCase(),
          ajustos: {},
          proposta: { original: eleccio.freeText, text: p.text, etiquetes: p.etiquetes, impactesBase: p.impactesBase },
        };
        opcioText = p.text;
        consequenciaProposta = p.consequencia;
        motiusExtra = Object.values(p.justificacio);
        propostaApi = {
          original: eleccio.freeText,
          text: p.text,
          interpretacio: p.interpretacio,
          viabilitat: p.viabilitat,
          motiuViabilitat: p.motiuViabilitat,
          justificacio: p.justificacio,
          etiquetes: p.etiquetes,
          avisos: p.avisos,
        };
      }

      // Tots els números es calculen abans de cridar la IA: l'ajust de la IA ja no en mou cap, així que
      // la partida nova, el resultat del torn i la situació següent no depenen de la seva resposta.
      const nova: PartidaApi = { ...partida, historial: [...partida.historial, jugada] };
      const sim = replay(toEngine(nova), basePartida);
      const torn = sim.torns.at(-1)!;
      const { resultat } = torn;
      const vei = partida.vei;
      // Un sol valor per a la targeta i per a la IA: el canvi de satisfacció que veu el jugador
      // (`canvi`, oblit inclòs). La IA escriu l'opinió en aquest sentit.
      const perfilsPerId = new Map(basePartida.perfils.map((p) => [p.id, p]));
      const efectes = resultat.satisfaccio.flatMap((s) => {
        const perfil = perfilsPerId.get(s.perfil);
        return perfil ? [{ perfil: s.perfil, canvi: s.canvi, motiu: motiuDelCanvi(perfil, s, resultat.impactes) }] : [];
      });
      // Les crides que no depenen l'una de l'altra van en paral·lel: les reaccions d'aquesta decisió i,
      // si la situació següent arriba per una decisió antiga, la seva introducció.
      const [ai, introduccioSeguent] = await Promise.all([
        deps.reactions.request({
          situacio: describeScenario(scenario),
          resposta: opcioText,
          context: {
            impactes: resultat.impactes,
            motius: [...torn.regles.map((r) => r.per), ...motiusExtra],
            efectes,
          },
          ...(vei ? { vei: {
            perfil: vei,
            satisfaccioAnterior: estat.satisfaccio[vei.id] ?? INITIAL_SATISFACTION,
            historial: historialText(partida),
          } } : {}),
        }),
        sim.seguent?.diferit ? demanaIntroduccio(sim.seguent) : Promise.resolve(undefined),
      ]);
      // Sense IA, la reserva continua viva: la conseqüència escrita de la biblioteca i una opinió per
      // perfil calculada amb el que li ha passat de veritat (ai/reserva.ts).
      const deReserva = ai.source === "reserva";
      const consequenciaBiblioteca = "opcioId" in eleccio
        ? situacioArbre(seguent.situacio).opcions[eleccio.opcioId.toUpperCase()]?.consequencia
        : undefined;
      const sortida = deReserva
        ? {
            ...ai.sortida,
            interpretacio: `S'aplica la mesura: «${opcioText}».`,
            reaccions: reaccionsDeReserva(basePartida.perfils, resultat.satisfaccio, resultat.impactes),
          }
        : ai.sortida;

      return {
        source: ai.source,
        ...(deReserva ? { motiuReserva: ai.motiu } : {}),
        interpretacio: propostaApi?.interpretacio ?? sortida.interpretacio,
        valida: true,
        consequencia: consequenciaProposta ?? (deReserva
          ? (consequenciaBiblioteca ?? "La decisió s'ha aplicat. Els indicadors mostren com ha afectat la plaça.")
          : sortida.consequencia),
        impactes: resultat.impactes,
        reaccions: buildReactions(basePartida.perfils, resultat.satisfaccio, sortida),
        indicadors: resultat.indicadors,
        convivencia: resultat.convivencia,
        estat: resultat.estat,
        regles: torn.regles.map((r) => r.per),
        ...(torn.diferit ? { diferit: diferitApi(torn.diferit) } : {}),
        partida: nova,
        seguent: seguentApi(sim.seguent),
        ...(propostaApi ? { proposta: propostaApi } : {}),
        ...(introduccioSeguent ? { introduccioSeguent } : {}),
      };
    },

    async introduccio(partida) {
      const { seguent } = replay(toEngine(partida), baseDe(partida));
      if (!seguent?.diferit) {
        throw new PartidaError(409, "La situació que toca no ve de cap decisió anterior.");
      }
      return demanaIntroduccio(seguent);
    },

    async resum(partida) {
      const engine = toEngine(partida);
      const basePartida = baseDe(partida);
      const sim = replay(engine, basePartida);
      if (sim.seguent) throw new PartidaError(409, "La partida encara no s'ha acabat.");
      const cf = contrafactuals(basePartida, engine);
      const ambTitol = (motiu: string) =>
        motiu.replace(/situació (\d+)/, (_, id: string) => `situació «${scenarioFor(Number(id)).titol}»`);

      const baseResum: Omit<ResumApi, "mediador"> = {
        real: cf.real,
        cami: sim.torns.map((t) => {
          const scenario = scenarioFor(t.situacio);
          const proposta = partida.historial[t.torn - 1]?.proposta;
          return {
            torn: t.torn,
            situacioId: scenario.id,
            titol: scenario.titol,
            categoria: scenario.categoria,
            canvisSatisfaccio: Object.fromEntries(t.resultat.satisfaccio.map(({ perfil, canvi }) => [perfil, canvi])),
            ...(t.diferit ? { diferit: diferitApi(t.diferit) } : {}),
            opcions: [
              ...scenario.opcions.map((o): OpcioCami => {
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
              // La proposta lliure surt com una branca més, comparada amb les opcions als «I si…?».
              ...(proposta ? [{ opcioId: "p", text: proposta.text, triada: true, proposta: true }] : []),
            ],
          };
        }),
      };

      const mediador = await deps.mediador.request(baseResum, basePartida.perfils);
      return { ...baseResum, mediador };
    },
  };
}
