/**
 * Constants del motor. Totes en un sol lloc perquè l'equip les pugui calibrar.
 */

/** Rang dels indicadors i de la satisfacció de cada perfil. */
export const MIN_VALUE = 0;
export const MAX_VALUE = 100;

/** Impactes de la IA: enters de −2 a +2. */
export const MAX_IMPACT = 2;
/** Ajust de la IA per perfil: −1, 0 o +1. */
export const MAX_AJUST = 1;

/** Cada punt d'impacte mou 5 punts l'indicador. */
export const POINTS_PER_IMPACT = 5;
/** Cada punt d'ajust mou 5 punts la satisfacció del perfil. */
export const POINTS_PER_AJUST = 5;

/** Satisfacció de cada perfil a l'inici de la partida. */
export const INITIAL_SATISFACTION = 50;

/** Un perfil per sota d'aquesta satisfacció penalitza la convivència. */
export const UNHAPPY_THRESHOLD = 25;
/** Punts de convivència que es perden per cada perfil per sota del llindar. */
export const PENALTY_PER_UNHAPPY = 10;
/** Punts de convivència que es perden per cada punt de desviació típica entre perfils. */
export const PENALTY_PER_DEVIATION_POINT = 0.5;

/**
 * Factor d'oblit de la satisfacció (💡 pendent de validar amb l'equip). A cada decisió vàlida,
 * la satisfacció de cada perfil es retorna una part cap al valor inicial abans de sumar-hi l'impacte.
 * 1 = acumulació estricta (sense oblit); 0,8 = cada torn es conserva el 80 % de la diferència.
 */
export const SATISFACTION_RETENTION = 0.8;
