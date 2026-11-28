import type { OpcionsVei, SeleccioVei, VeiPersonalitzat } from "../api/types";

export const LIMITS_TRIA = { aficions: 4, personalitat: 3, prioritats: 3 } as const;
const CAP_NECESSITAT = "cap";

export const seleccioBuida: SeleccioVei = {
  nom: "",
  edat: "",
  ocupacio: "",
  familia: "",
  mobilitat: [],
  aficions: [],
  personalitat: [],
  prioritats: [],
  necessitats: [],
  avatar: "",
};

export function nomValid(nom: string, max: number): boolean {
  const normalitzat = nom.normalize().trim();
  return normalitzat.length <= max && /^\p{L}[\p{L}\p{M} .'’·-]*$/u.test(normalitzat);
}

const NOMS = ["Aina", "Àlex", "Biel", "Bruna", "Èlia", "Iu", "Jan", "Lia", "Lluc", "Mar", "Martí", "Ona", "Pol", "Salma"];

export function nomAleatori(ara: string): string {
  const possibles = NOMS.filter((nom) => nom !== ara);
  return possibles[Math.floor(Math.random() * possibles.length)]!;
}

export function alternaOpcio(tria: string[], id: string, limit = Infinity): string[] {
  if (tria.includes(id)) return tria.filter((opcio) => opcio !== id);
  return tria.length < limit ? [...tria, id] : tria;
}

export function alternaNecessitat(tria: string[], id: string): string[] {
  if (id === CAP_NECESSITAT) return tria.includes(id) ? [] : [id];
  return alternaOpcio(tria.filter((opcio) => opcio !== CAP_NECESSITAT), id);
}

export function mouPrioritat(tria: string[], index: number, pas: -1 | 1): string[] {
  const desti = index + pas;
  if (index < 0 || index >= tria.length || desti < 0 || desti >= tria.length) return tria;
  const resultat = [...tria];
  [resultat[index], resultat[desti]] = [resultat[desti]!, resultat[index]!];
  return resultat;
}

const esObjecte = (dades: unknown): dades is Record<string, unknown> =>
  typeof dades === "object" && dades !== null && !Array.isArray(dades);
const esText = (dada: unknown): dada is string => typeof dada === "string" && !!dada.trim();
const esLlista = (dada: unknown): dada is string[] => Array.isArray(dada) && dada.every(esText);

function esSeleccio(dades: unknown, opcions?: OpcionsVei): dades is SeleccioVei {
  if (!esObjecte(dades) || !esText(dades.nom)) return false;
  const valida = (camp: keyof OpcionsVei, valor: unknown) =>
    esText(valor) && (!opcions || opcions[camp].some(({ id }) => id === valor));
  const validaLlista = (
    camp: "mobilitat" | "aficions" | "personalitat" | "prioritats" | "necessitats",
    min = 0,
    max = Infinity,
  ) => {
    const llista = dades[camp];
    return esLlista(llista) && llista.length >= min && llista.length <= max &&
      new Set(llista).size === llista.length && llista.every((id) => valida(camp, id));
  };
  return (
    valida("edat", dades.edat) &&
    valida("ocupacio", dades.ocupacio) &&
    valida("familia", dades.familia) &&
    (dades.entorn === undefined || valida("entorn", dades.entorn)) &&
    valida("avatar", dades.avatar) &&
    validaLlista("mobilitat", 1) &&
    validaLlista("aficions", 0, LIMITS_TRIA.aficions) &&
    validaLlista("personalitat", 0, LIMITS_TRIA.personalitat) &&
    validaLlista("prioritats", LIMITS_TRIA.prioritats, LIMITS_TRIA.prioritats) &&
    esLlista(dades.necessitats) && validaLlista("necessitats") &&
    (!dades.necessitats.includes(CAP_NECESSITAT) || dades.necessitats.length === 1)
  );
}

/** Comprova les respostes de generació i les fitxes recuperades del dispositiu. */
export function esVeiPersonalitzat(dades: unknown, opcions?: OpcionsVei): dades is VeiPersonalitzat {
  if (!esObjecte(dades) || dades.id !== "personalitzat" || !esObjecte(dades.personalitzat)) return false;
  const { seleccio, detalls } = dades.personalitzat;
  const { pesos } = dades;
  return (
    esSeleccio(seleccio, opcions) && dades.nom === seleccio.nom &&
    esText(dades.rol) && typeof dades.edat === "number" && Number.isInteger(dades.edat) &&
    dades.edat >= 0 && dades.edat <= 120 && dades.emoji === "🙂" &&
    esText(dades.descripcio) && esLlista(dades.necessitats) && esLlista(dades.molesties) &&
    esText(dades.horaris) && esText(dades.toDeVeu) && esText(dades.reaccioReserva) &&
    esObjecte(pesos) && ["descans", "accessibilitat", "economia", "vidaSocial", "espaiCuidat"].every((id) => {
      const pes = pesos[id];
      return typeof pes === "number" && Number.isInteger(pes) && pes >= 0 && pes <= 3;
    }) &&
    esObjecte(detalls) && esText(detalls.personalitat) && esText(detalls.espaiPublic) &&
    esLlista(detalls.interessos) && esLlista(detalls.conflictes) && Array.isArray(detalls.prioritats) &&
    detalls.prioritats.length === seleccio.prioritats.length &&
    detalls.prioritats.every((p, i) => esObjecte(p) && p.id === seleccio.prioritats[i] && esText(p.motiu))
  );
}
