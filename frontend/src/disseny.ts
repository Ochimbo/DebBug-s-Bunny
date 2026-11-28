import { useWindowDimensions } from "react-native";

/** A partir d'aquesta amplada (en punts) es fa servir la distribució d'ordinador. */
export const AMPLADA_ORDINADOR = 900;

/** Amplada màxima del contingut a l'ordinador (a més, es queda centrat). */
export const MAX_AMPLADA_ORDINADOR = 1200;

/**
 * Com s'ha de distribuir la pantalla. Es decideix per l'amplada i no per la plataforma: així una
 * finestra estreta a l'ordinador es veu com al mòbil i una tauleta en horitzontal, com a l'ordinador.
 */
export function useDisseny(): { esAmple: boolean; amplada: number } {
  const { width } = useWindowDimensions();
  return { esAmple: width >= AMPLADA_ORDINADOR, amplada: width };
}
