/**
 * Esperes entre intents quan falla la càrrega del joc: 1 s, 2 s i 4 s (4 intents en total). Cobreix
 * el cas que el backend encara estigui arrencant quan s'obre l'app, i els talls curts de wifi.
 */
export const ESPERES_REINTENT_MS = [1_000, 2_000, 4_000] as const;

const dormir = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Executa `intent` i, si falla, el torna a provar després de cada espera. Si tots fallen, llança l'últim
 * error. `cancelat` atura els reintents (p. ex. si la pantalla ja no hi és).
 */
export async function ambReintents<T>(
  intent: () => Promise<T>,
  opcions: { esperes?: readonly number[]; dorm?: (ms: number) => Promise<void>; cancelat?: () => boolean } = {},
): Promise<T> {
  const { esperes = ESPERES_REINTENT_MS, dorm = dormir, cancelat = () => false } = opcions;
  let darrer: unknown;
  for (let i = 0; i <= esperes.length; i++) {
    try {
      return await intent();
    } catch (error) {
      darrer = error;
      if (i === esperes.length || cancelat()) break;
      await dorm(esperes[i]!);
      if (cancelat()) break;
    }
  }
  throw darrer;
}
