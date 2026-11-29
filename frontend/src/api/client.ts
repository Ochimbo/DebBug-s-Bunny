import Constants from "expo-constants";
import { Platform } from "react-native";
import { esVeiPersonalitzat } from "../game/veiPersonalitzat";
import { resolveApiUrl } from "./resolveApiUrl";
import type {
  DecisionRequest,
  DecisionResult,
  EstatPartida,
  GameContent,
  Introduccio,
  MediadorResult,
  MediadorSortida,
  PartidaApi,
  PropostaInvalidada,
  ResumApi,
  SeleccioVei,
  SimulacioApi,
  SimulacioInvalidada,
  VeiPersonalitzat,
} from "./types";

/** Deixa marge perquè Render desperti el servei gratuït després d'inactivitat. */
const GAME_TIMEOUT_MS = 90_000;
/** La IA té 12 s per crida i pot reintentar una vegada: cal marge per a totes dues. */
const DECISION_TIMEOUT_MS = 35_000;
/** Una sola crida a la IA (12 s) més marge. */
const INTRO_TIMEOUT_MS = 15_000;
/** El simulador fa dues crides seguides (la idea i les opinions), cadascuna amb un reintent possible. */
const SIMULAR_TIMEOUT_MS = 60_000;

const API_URL = resolveApiUrl({
  // Expo només injecta la variable si s'hi accedeix exactament així.
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  expoHostUri: Constants.expoConfig?.hostUri,
  webHostname: Platform.OS === "web" ? globalThis.location?.hostname : undefined,
});

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiUrl(): string | undefined {
  return API_URL;
}

/** Missatge d'error que envia el backend (`{ error: "..." }`), si n'hi ha. */
async function serverMessage(res: Response): Promise<string | undefined> {
  try {
    const body = (await res.json()) as { error?: unknown };
    return typeof body.error === "string" ? body.error : undefined;
  } catch {
    return undefined;
  }
}

async function requestJson(path: string, timeoutMs: number, init: RequestInit = {}): Promise<unknown> {
  if (!API_URL) {
    throw new ApiError(
      "No s'ha pogut deduir on és el backend (passa en mode túnel). " +
        "Posa EXPO_PUBLIC_API_URL a frontend/.env i reinicia Expo amb `npx expo start -c`.",
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
    if (!res.ok) {
      const detail = await serverMessage(res);
      throw new ApiError(detail ?? `El servidor ha respost amb l'error ${res.status}.`);
    }
    return await res.json();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const reason = controller.signal.aborted ? "ha trigat massa a respondre" : "no respon";
    throw new ApiError(
      `El servidor (${API_URL}) ${reason}. Comprova que el backend està engegat ` +
        "i que el mòbil és a la mateixa xarxa.",
    );
  } finally {
    clearTimeout(timer);
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function isGameContent(data: unknown): data is GameContent {
  return (
    isObject(data) &&
    Array.isArray(data.perfils) &&
    Array.isArray(data.indicadors) &&
    Array.isArray(data.situacions)
  );
}

function isDecisionResult(data: unknown): data is DecisionResult {
  return (
    isObject(data) &&
    (data.source === "ia" || data.source === "reserva") &&
    typeof data.consequencia === "string" &&
    Array.isArray(data.reaccions) &&
    Array.isArray(data.regles) &&
    isObject(data.indicadors) &&
    isObject(data.convivencia) &&
    isObject(data.partida) &&
    (data.seguent === null || isObject(data.seguent))
  );
}

const isEstatPartida = (data: unknown): data is EstatPartida =>
  isObject(data) && isObject(data.partida) && (data.seguent === null || isObject(data.seguent));

const isIntroduccio = (data: unknown): data is Introduccio =>
  isObject(data) && typeof data.text === "string" && typeof data.situacioId === "string";

function isMediadorSortida(data: unknown): data is MediadorSortida {
  return (
    isObject(data) &&
    typeof data.sintesi === "string" &&
    Array.isArray(data.decisions) &&
    typeof data.perspectives === "string" &&
    typeof data.contrafactuals === "string"
  );
}

function isMediadorResult(data: unknown): data is MediadorResult {
  return (
    isObject(data) &&
    (data.source === "ia" || data.source === "reserva") &&
    isMediadorSortida(data.sortida)
  );
}

const isResum = (data: unknown): data is ResumApi =>
  isObject(data) &&
  isObject(data.real) &&
  Array.isArray(data.cami) &&
  isMediadorResult(data.mediador);

function postJson(path: string, body: unknown, timeoutMs: number): Promise<unknown> {
  return requestJson(path, timeoutMs, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function checked<T>(data: unknown, guard: (d: unknown) => d is T): T {
  if (!guard(data)) throw new ApiError("La resposta del servidor no té el format esperat.");
  return data;
}

/** Comença una partida (sense `partida`) o diu quina situació toca. */
export async function postPartida(body: { partida?: PartidaApi; vei?: VeiPersonalitzat } = {}): Promise<EstatPartida> {
  return checked(await postJson("/api/partida", body, GAME_TIMEOUT_MS), isEstatPartida);
}

export async function postVeiPersonalitzat(seleccio: SeleccioVei): Promise<VeiPersonalitzat> {
  return checked(await postJson("/api/vei-personalitzat", seleccio, DECISION_TIMEOUT_MS), esVeiPersonalitzat);
}

export async function postIntroduccio(partida: PartidaApi): Promise<Introduccio> {
  return checked(await postJson("/api/introduccio", { partida }, INTRO_TIMEOUT_MS), isIntroduccio);
}

export async function postResum(partida: PartidaApi): Promise<ResumApi> {
  return checked(await postJson("/api/resum", { partida }, INTRO_TIMEOUT_MS), isResum);
}

export async function fetchGame(): Promise<GameContent> {
  const data = await requestJson("/api/game", GAME_TIMEOUT_MS);
  if (!isGameContent(data)) {
    throw new ApiError("La resposta del servidor no té el format esperat.");
  }
  return data;
}

const isInvalidada = (data: unknown): data is PropostaInvalidada =>
  isObject(data) && isObject(data.invalidacio) && isObject(data.partida);

const isSimulacio = (data: unknown): data is SimulacioApi =>
  isObject(data) &&
  data.source === "ia" &&
  typeof data.consequencia === "string" &&
  Array.isArray(data.reaccions) &&
  isObject(data.indicadors) &&
  isObject(data.convivencia) &&
  isObject(data.situacio) &&
  isObject(data.proposta);

const isSimulacioInvalidada = (data: unknown): data is SimulacioInvalidada =>
  isObject(data) && isObject(data.invalidacio) && !("partida" in data);

/** «💡 Prova la teva idea»: el resultat d'un sol torn, o la invalidació si la idea no compta. */
export async function postSimular(problema: string, solucio: string): Promise<SimulacioApi | SimulacioInvalidada> {
  const data = await postJson("/api/simular", { problema, solucio }, SIMULAR_TIMEOUT_MS);
  if (isSimulacioInvalidada(data)) return data;
  return checked(data, isSimulacio);
}

/** Decideix: el resultat del torn, o la invalidació si la proposta lliure no compta. */
export async function postDecision(request: DecisionRequest): Promise<DecisionResult | PropostaInvalidada> {
  const data = await postJson("/api/decision", request, DECISION_TIMEOUT_MS);
  if (isInvalidada(data)) return data;
  return checked(data, isDecisionResult);
}
