export const DEFAULT_API_PORT = 3001;

/** Els túnels d'Expo (`expo start --tunnel`) només exposen Metro, no el backend. */
const EXPO_TUNNEL_SUFFIX = ".exp.direct";

export interface ApiUrlSources {
  /** EXPO_PUBLIC_API_URL: si hi és, mana sempre. */
  envUrl?: string;
  /** Adreça amb què Expo Go ha descarregat l'app, p. ex. "10.60.217.74:8081". */
  expoHostUri?: string;
  /** A la versió web, el servidor de la pàgina (normalment "localhost"). */
  webHostname?: string;
  port?: number;
}

function hostFromExpoHostUri(hostUri: string | undefined): string | undefined {
  const host = hostUri?.split("/")[0]?.split(":")[0]?.trim();
  if (!host || host.endsWith(EXPO_TUNNEL_SUFFIX)) return undefined;
  return host;
}

/**
 * Decideix on és el backend. Ordre: EXPO_PUBLIC_API_URL → IP d'Expo Go → servidor de la pàgina web.
 * Com que el backend corre al mateix portàtil que Expo, la IP d'Expo Go segueix la xarxa
 * encara que el portàtil canviï de Wi‑Fi.
 */
export function resolveApiUrl({
  envUrl,
  expoHostUri,
  webHostname,
  port = DEFAULT_API_PORT,
}: ApiUrlSources): string | undefined {
  const explicit = envUrl?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const host = hostFromExpoHostUri(expoHostUri) ?? (webHostname?.trim() || undefined);
  return host ? `http://${host}:${port}` : undefined;
}
