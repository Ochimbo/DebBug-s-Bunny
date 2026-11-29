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

/**
 * Un canvi de satisfacció més petit que això (en valor absolut) el perfil el viu com «gairebé no em
 * canvia res». La IA i la reserva parlen d'acord amb aquest llindar.
 */
export const NEUTRAL_CHANGE = 5;

/**
 * Impacte directe de la biblioteca (`impactes` per perfil, −2…+2): només en compta la part relativa,
 * la diferència respecte de la mitjana dels perfils en aquella opció. Així diu qui hi surt més ben
 * parat i qui menys, sense fer que tot agradi a tothom (la biblioteca té molts més positius que
 * negatius). Cada punt per sobre o per sota de la mitjana mou 10 punts la satisfacció.
 */
export const POINTS_PER_RELATIVE_IMPACT = 10;

/**
 * La satisfacció es mesura respecte del que es podia haver fet: de l'impacte de l'opció triada se'n
 * resta aquesta fracció de la mitjana de les opcions de la situació. Els indicadors es mouen amb
 * l'impacte sencer. 0 = sense referència (abans, tota mesura positiva agradava a tothom);
 * 1 = respecte de la mitjana sencera.
 *
 * Calibrat amb 2.000 partides a l'atzar: amb 0 la convivència final era 89 i cap perfil no baixava
 * de 25; amb 0,5 (i l'impacte directe a 10) és 62, i en un 15 % de partides algú hi queda per sota.
 */
export const SATISFACTION_REFERENCE_WEIGHT = 0.5;

/**
 * Màxim que una sola decisió pot moure la satisfacció d'un perfil (en valor absolut, oblit inclòs).
 * Sense límit, una decisió arribava a moure 49 punts (de 50 a 99); a l'inici del mandat, la mediana
 * de les 780 reaccions possibles és 12 i el 10 % més alt passa de 28. Amb 25, una decisió marca molt
 * però no decideix sola la partida.
 */
export const MAX_CANVI_PER_DECISIO = 25;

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
