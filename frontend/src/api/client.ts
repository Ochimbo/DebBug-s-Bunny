import Constants from "expo-constants";
import { Platform } from "react-native";
import { resolveApiUrl } from "./resolveApiUrl";
import type { GameContent } from "./types";

const REQUEST_TIMEOUT_MS = 8000;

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

async function getJson(path: string): Promise<unknown> {
  if (!API_URL) {
    throw new ApiError(
      "No s'ha pogut deduir on és el backend (passa en mode túnel). " +
        "Posa EXPO_PUBLIC_API_URL a frontend/.env i reinicia Expo amb `npx expo start -c`.",
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: controller.signal });
    if (!res.ok) {
      throw new ApiError(`El servidor ha respost amb l'error ${res.status}.`);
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

function isGameContent(data: unknown): data is GameContent {
  if (typeof data !== "object" || data === null) return false;
  const d = data as Record<string, unknown>;
  return Array.isArray(d.perfils) && Array.isArray(d.indicadors) && Array.isArray(d.situacions);
}

export async function fetchGame(): Promise<GameContent> {
  const data = await getJson("/api/game");
  if (!isGameContent(data)) {
    throw new ApiError("La resposta del servidor no té el format esperat.");
  }
  return data;
}
