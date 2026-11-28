import Constants from "expo-constants";
import { Platform } from "react-native";
import { resolveApiUrl } from "./resolveApiUrl";
import type { DecisionRequest, DecisionResult, GameContent } from "./types";

const GAME_TIMEOUT_MS = 8000;
/** La IA té 12 s per crida i pot reintentar una vegada: cal marge per a totes dues. */
const DECISION_TIMEOUT_MS = 35_000;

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
    isObject(data.indicadors) &&
    isObject(data.convivencia) &&
    isObject(data.estat)
  );
}

export async function fetchGame(): Promise<GameContent> {
  const data = await requestJson("/api/game", GAME_TIMEOUT_MS);
  if (!isGameContent(data)) {
    throw new ApiError("La resposta del servidor no té el format esperat.");
  }
  return data;
}

export async function postDecision(request: DecisionRequest): Promise<DecisionResult> {
  const data = await requestJson("/api/decision", DECISION_TIMEOUT_MS, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!isDecisionResult(data)) {
    throw new ApiError("La resposta del servidor no té el format esperat.");
  }
  return data;
}
