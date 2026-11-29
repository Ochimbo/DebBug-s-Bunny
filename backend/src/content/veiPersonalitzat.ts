import { z } from "zod";
import { IMPACT_INDICATOR_IDS, MAX_WEIGHT, profileSchema, type ImpactIndicatorId, type Weights } from "./schemas.js";

export const VEI_PERSONALITZAT_ID = "personalitzat";
export const MAX_NOM_VEI = 48;

/** El catàleg que valida el backend i que l'app mostra a l'assistent. */
export const opcionsVei = {
  edat: [
    { id: "menys18", text: "Menys de 18 anys", min: 0, max: 17 },
    { id: "de18a30", text: "Entre 18 i 30 anys", min: 18, max: 30 },
    { id: "de31a45", text: "Entre 31 i 45 anys", min: 31, max: 45 },
    { id: "de46a65", text: "Entre 46 i 65 anys", min: 46, max: 65 },
    { id: "mes65", text: "Més de 65 anys", min: 66, max: 120 },
  ],
  ocupacio: [
    { id: "estudiant", text: "Estudiant" },
    { id: "diurna", text: "Treball amb horari diürn" },
    { id: "nocturna", text: "Treball amb horari nocturn" },
    { id: "comerciant", text: "Comerciant" },
    { id: "hostaleria", text: "Treball a l’hostaleria" },
    { id: "jubilada", text: "Persona jubilada" },
    { id: "atur", text: "Persona en situació d’atur" },
    { id: "teletreball", text: "Treball des de casa" },
    { id: "altres", text: "Altres" },
  ],
  familia: [
    { id: "sol", text: "Viu sol" },
    { id: "parella", text: "Viu en parella" },
    { id: "fillsPetits", text: "Té fills petits" },
    { id: "fillsAdolescents", text: "Té fills adolescents" },
    { id: "compartit", text: "Comparteix habitatge" },
    { id: "dependents", text: "Té persones dependents a càrrec" },
  ],
  entorn: [
    { id: "placaActiva", text: "Plaça amb molta activitat" },
    { id: "carrerTranquil", text: "Carrer tranquil" },
    { id: "barri", text: "Un altre punt del barri" },
  ],
  mobilitat: [
    { id: "peu", text: "A peu" },
    { id: "bicicleta", text: "Bicicleta" },
    { id: "patinet", text: "Patinet elèctric" },
    { id: "transportPublic", text: "Transport públic" },
    { id: "vehiclePrivat", text: "Vehicle privat" },
    { id: "cadiraRodes", text: "Cadira de rodes" },
    { id: "altresAjudes", text: "Altres ajudes a la mobilitat" },
  ],
  aficions: [
    { id: "esport", text: "Practicar esport" },
    { id: "passejar", text: "Passejar" },
    { id: "festa", text: "Sortir de festa" },
    { id: "bars", text: "Anar a bars i restaurants" },
    { id: "tranquil", text: "Gaudir de la tranquil·litat" },
    { id: "cultura", text: "Participar en activitats culturals" },
    { id: "festesPopulars", text: "Participar en festes populars" },
    { id: "animals", text: "Passejar animals de companyia" },
    { id: "familia", text: "Passar temps amb la família" },
    { id: "espaisVerds", text: "Gaudir dels espais verds" },
    { id: "veinat", text: "Participar en activitats veïnals" },
    { id: "compres", text: "Anar de compres" },
  ],
  personalitat: [
    { id: "sociable", text: "Sociable" },
    { id: "reservat", text: "Reservat" },
    { id: "empatic", text: "Empàtic" },
    { id: "exigent", text: "Exigent" },
    { id: "flexible", text: "Flexible" },
    { id: "pragmatic", text: "Pragmàtic" },
    { id: "dialogant", text: "Dialogant" },
    { id: "actiu", text: "Actiu" },
    { id: "pacient", text: "Pacient" },
    { id: "compromes", text: "Compromès amb el barri" },
  ],
  prioritats: [
    { id: "descans", text: "Descans i tranquil·litat" },
    { id: "accessibilitat", text: "Accessibilitat" },
    { id: "seguretat", text: "Seguretat" },
    { id: "oci", text: "Oci i vida nocturna" },
    { id: "economia", text: "Economia i comerç local" },
    { id: "mediAmbient", text: "Medi ambient i sostenibilitat" },
    { id: "cultura", text: "Cultura i tradicions" },
    { id: "convivencia", text: "Convivència veïnal" },
    { id: "mobilitat", text: "Mobilitat" },
    { id: "neteja", text: "Neteja de l’espai públic" },
    { id: "llibertat", text: "Llibertat individual" },
    { id: "benestarFamiliar", text: "Benestar familiar" },
    { id: "inclusio", text: "Inclusió i diversitat" },
  ],
  necessitats: [
    { id: "descansDiurn", text: "Necessita descansar durant el dia" },
    { id: "mobilitat", text: "Té dificultats de mobilitat" },
    { id: "soroll", text: "Té sensibilitat al soroll" },
    { id: "accessible", text: "Necessita espais accessibles" },
    { id: "carrega", text: "Necessita zones de càrrega i descàrrega" },
    { id: "joc", text: "Necessita espais de joc infantils" },
    { id: "animals", text: "Necessita espais per a animals" },
    { id: "nouvingut", text: "Fa poc que viu al barri" },
    { id: "llengua", text: "Encara està aprenent el català i el castellà" },
    { id: "sensorial", text: "Té sensibilitat sensorial" },
    { id: "recursos", text: "Té pocs recursos econòmics" },
    { id: "cap", text: "No té necessitats específiques" },
  ],
  avatar: [
    { id: "olivera", text: "Olivera" },
    { id: "teula", text: "Teula" },
    { id: "riu", text: "Riu" },
    { id: "espigol", text: "Espígol" },
    { id: "ocre", text: "Ocre" },
    { id: "rambla", text: "Rambla" },
  ],
} as const;

function ids<const Options extends readonly { id: string }[]>(opcions: Options) {
  return z.enum(opcions.map((opcio) => opcio.id) as Options[number]["id"][]);
}

function llistaUnica<T extends z.ZodType>(tipus: T, max: number, min = 0) {
  return z.array(tipus).min(min).max(max).refine((valors) => new Set(valors).size === valors.length, {
    message: "Cada opció només es pot triar una vegada.",
  });
}

const prioritat = ids(opcionsVei.prioritats);
const nomVei = z.string().normalize().trim().max(MAX_NOM_VEI)
  .regex(/^\p{L}[\p{L}\p{M} .'’·-]*$/u, "Escriu un nom vàlid amb lletres.")
  .transform((nom) => nom.replace(/ +/g, " "));

export const seleccioVeiSchema = z.strictObject({
  nom: nomVei,
  edat: ids(opcionsVei.edat),
  ocupacio: ids(opcionsVei.ocupacio),
  familia: ids(opcionsVei.familia),
  entorn: ids(opcionsVei.entorn).optional(),
  mobilitat: llistaUnica(ids(opcionsVei.mobilitat), opcionsVei.mobilitat.length, 1),
  aficions: llistaUnica(ids(opcionsVei.aficions), 4),
  personalitat: llistaUnica(ids(opcionsVei.personalitat), 3),
  prioritats: llistaUnica(prioritat, 3, 3),
  necessitats: llistaUnica(ids(opcionsVei.necessitats), opcionsVei.necessitats.length)
    .refine((valors) => !valors.includes("cap") || valors.length === 1, {
      message: "Si no té necessitats específiques, desmarca les altres opcions.",
    }),
  avatar: ids(opcionsVei.avatar),
});

export type SeleccioVei = z.infer<typeof seleccioVeiSchema>;

const text = (max: number) => z.string().trim().min(1).max(max).regex(/^[^\p{Cc}]+$/u);
const llistaText = (max: number) => llistaUnica(text(140), max, 1);
/** Pes de seguretat si no n'hi ha (fitxes d'abans de l'indicador); `limitaPesos` l'ajusta a la selecció. */
const PES_SEGURETAT_PER_DEFECTE = 1;
const esObjecte = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);
const ambSeguretat = (pesos: unknown): unknown =>
  esObjecte(pesos) && !("seguretat" in pesos) ? { ...pesos, seguretat: PES_SEGURETAT_PER_DEFECTE } : pesos;

const campsAi = profileSchema.pick({ edat: true }).extend({
  descripcio: text(420),
  necessitats: llistaText(opcionsVei.necessitats.length - 1),
  molesties: llistaText(4),
  horaris: text(180),
  toDeVeu: text(160),
  pesos: z.preprocess(
    ambSeguretat,
    profileSchema.shape.pesos.refine((pesos) => Object.values(pesos).every(Number.isInteger), {
      message: "Els pesos han de ser enters entre 0 i 3.",
    }),
  ),
  reaccioReserva: text(220),
});

const detallsVei = z.strictObject({
  personalitat: text(240),
  interessos: llistaText(4),
  prioritats: z.array(z.strictObject({ id: prioritat, motiu: text(150) })).length(3),
  espaiPublic: text(240),
  conflictes: llistaText(3),
});

export const veiGeneratSchema = campsAi.extend({ detalls: detallsVei });

/** Aproximem les prioritats als indicadors existents. Els altres matisos compten a la reacció de la IA. */
const indicadorPrioritat: Partial<Record<SeleccioVei["prioritats"][number], ImpactIndicatorId>> = {
  descans: "descans",
  accessibilitat: "accessibilitat",
  seguretat: "seguretat",
  oci: "vidaSocial",
  economia: "economia",
  mediAmbient: "espaiCuidat",
  cultura: "vidaSocial",
  convivencia: "vidaSocial",
  mobilitat: "accessibilitat",
  neteja: "espaiCuidat",
  // Que tothom pugui fer servir la plaça i entendre'n la informació, sigui d'on sigui.
  inclusio: "accessibilitat",
};

const indicadorNecessitat: Partial<Record<SeleccioVei["necessitats"][number], ImpactIndicatorId>> = {
  descansDiurn: "descans",
  mobilitat: "accessibilitat",
  soroll: "descans",
  accessible: "accessibilitat",
  carrega: "accessibilitat",
  joc: "vidaSocial",
  animals: "espaiCuidat",
  nouvingut: "vidaSocial",
  llengua: "accessibilitat",
  sensorial: "descans",
  // «recursos» no té indicador propi: el matís el recull la reacció de la IA.
};

/** Acota els pesos suggerits segons l'ordre de les prioritats i les necessitats explícites. */
export function limitaPesos(seleccio: SeleccioVei, suggerits: Weights): Weights {
  const prioritats = seleccio.prioritats.map((id) => indicadorPrioritat[id]);
  const necessitats = seleccio.necessitats.map((id) => indicadorNecessitat[id]);
  return Object.fromEntries(IMPACT_INDICATOR_IDS.map((id) => {
    const ordre = prioritats.indexOf(id);
    const necessitat = necessitats.includes(id);
    const minim = Math.max([2, 2, 1][ordre] ?? 0, necessitat ? 2 : 0);
    const maxim = ordre === 0 ? MAX_WEIGHT : ordre >= 0 || necessitat ? 2 : 1;
    return [id, Math.min(maxim, Math.max(minim, suggerits[id]))];
  })) as Weights;
}

type OpcioVei = { id: string; text: string };
function etiqueta(opcions: readonly OpcioVei[], id: string): string {
  return opcions.find((opcio) => opcio.id === id)!.text;
}

export const rolVei = (seleccio: SeleccioVei): string =>
  seleccio.ocupacio === "altres" ? "Resident de la plaça" : etiqueta(opcionsVei.ocupacio, seleccio.ocupacio);

export const franjaVei = (seleccio: SeleccioVei) => opcionsVei.edat.find(({ id }) => id === seleccio.edat)!;

/** La IA rep etiquetes comprensibles i l'ordre triat, amb els identificadors necessaris per validar-la. */
export function descriuSeleccioVei(seleccio: SeleccioVei) {
  const { text, min, max } = franjaVei(seleccio);
  return {
    nom: seleccio.nom,
    edat: { franja: text, min, max },
    ocupacio: etiqueta(opcionsVei.ocupacio, seleccio.ocupacio),
    familia: etiqueta(opcionsVei.familia, seleccio.familia),
    entorn: seleccio.entorn && etiqueta(opcionsVei.entorn, seleccio.entorn),
    mobilitat: seleccio.mobilitat.map((id) => etiqueta(opcionsVei.mobilitat, id)),
    aficions: seleccio.aficions.map((id) => etiqueta(opcionsVei.aficions, id)),
    personalitat: seleccio.personalitat.map((id) => etiqueta(opcionsVei.personalitat, id)),
    prioritats: seleccio.prioritats.map((id) => ({ id, text: etiqueta(opcionsVei.prioritats, id) })),
    necessitats: seleccio.necessitats.map((id) => etiqueta(opcionsVei.necessitats, id)),
  };
}

/**
 * Un veí desat a l'app abans de l'indicador de seguretat no en té pes: es dedueix de la seva
 * selecció amb `limitaPesos`, igual que la resta, perquè la fitxa continuï sent vàlida.
 */
function ambSeguretatDeLaSeleccio(valor: unknown): unknown {
  if (!esObjecte(valor) || !esObjecte(valor.pesos) || "seguretat" in valor.pesos) return valor;
  const seleccio = seleccioVeiSchema.safeParse(esObjecte(valor.personalitzat) ? valor.personalitzat.seleccio : undefined);
  const pesos = ambSeguretat(valor.pesos) as Weights;
  if (!seleccio.success) return { ...valor, pesos };
  return { ...valor, pesos: { ...pesos, seguretat: limitaPesos(seleccio.data, pesos).seguretat } };
}

export const veiPersonalitzatSchema = z.preprocess(ambSeguretatDeLaSeleccio, profileSchema.extend({
  ...campsAi.shape,
  id: z.literal(VEI_PERSONALITZAT_ID),
  nom: nomVei,
  emoji: z.literal("🙂"),
  personalitzat: z.strictObject({ seleccio: seleccioVeiSchema, detalls: detallsVei }),
}).superRefine((vei, ctx) => {
  const { seleccio, detalls } = vei.personalitzat;
  const { min, max } = franjaVei(seleccio);
  if (vei.edat < min || vei.edat > max) {
    ctx.addIssue({ code: "custom", path: ["edat"], message: "L'edat ha de correspondre a la franja triada." });
  }
  if (detalls.prioritats.some(({ id }, i) => id !== seleccio.prioritats[i])) {
    ctx.addIssue({
      code: "custom",
      path: ["personalitzat", "detalls", "prioritats"],
      message: "Les prioritats han de coincidir amb les triades i seguir el mateix ordre.",
    });
  }
  if (vei.nom !== seleccio.nom || vei.rol !== rolVei(seleccio)) {
    ctx.addIssue({ code: "custom", message: "El nom i el rol han de correspondre a la selecció." });
  }
  const pesos = limitaPesos(seleccio, vei.pesos);
  if (IMPACT_INDICATOR_IDS.some((id) => pesos[id] !== vei.pesos[id])) {
    ctx.addIssue({ code: "custom", path: ["pesos"], message: "Els pesos no concorden amb la selecció." });
  }
}));

export type VeiPersonalitzat = z.infer<typeof veiPersonalitzatSchema>;
