const CONSONANTS = "[bcdfgjklmnpqrstvwxyzç]";

/**
 * Normalitza apòstrofs corbs i corregeix casos evidents on el model
 * apostrofa un pronom feble davant d'una consonant (p. ex. "m'costarà" -> "em costarà").
 */
export function netejaApostrof(text: string): string {
  if (!text) return text;

  const normalitzat = text.replace(/[\u2018\u2019\u02BC]/g, "'");

  return normalitzat.replace(
    new RegExp(`(^|[^\\p{L}\\p{N}_])([mMtTsSnN])'(?=${CONSONANTS})`, "gu"),
    (_match, prefix: string, lletra: string) => {
      const esMajuscula = lletra === lletra.toUpperCase();
      const formaPlena = esMajuscula ? `E${lletra.toLowerCase()}` : `e${lletra.toLowerCase()}`;
      return `${prefix}${formaPlena} `;
    },
  );
}