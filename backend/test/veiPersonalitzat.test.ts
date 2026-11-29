import { describe, expect, it } from "vitest";
import { descriuSeleccioVei, limitaPesos, seleccioVeiSchema, type SeleccioVei } from "../src/content/veiPersonalitzat.js";
import type { Weights } from "../src/content/schemas.js";

const PESOS_BAIXOS: Weights = { descans: 0, accessibilitat: 0, economia: 0, vidaSocial: 0, espaiCuidat: 0, seguretat: 0 };

/** Una veïna nouvinguda que encara aprèn la llengua: el perfil que les situacions d'inclusió necessiten. */
const seleccioInclusiva = (canvis: Partial<SeleccioVei> = {}): SeleccioVei => seleccioVeiSchema.parse({
  nom: "Amina",
  edat: "de31a45",
  ocupacio: "diurna",
  familia: "fillsPetits",
  mobilitat: ["peu"],
  aficions: ["familia"],
  personalitat: ["dialogant"],
  prioritats: ["inclusio", "benestarFamiliar", "economia"],
  necessitats: ["nouvingut", "llengua"],
  avatar: "olivera",
  ...canvis,
});

describe("veí personalitzat inclusiu", () => {
  it("accepta les necessitats i la prioritat d'inclusió noves", () => {
    const seleccio = seleccioInclusiva({ necessitats: ["nouvingut", "llengua", "sensorial", "recursos"] });
    expect(descriuSeleccioVei(seleccio).prioritats[0]).toEqual({ id: "inclusio", text: "Inclusió i diversitat" });
    expect(descriuSeleccioVei(seleccio).necessitats).toContain("Encara està aprenent el català i el castellà");
  });

  it("dona pes a l'accessibilitat quan la inclusió és la prioritat principal", () => {
    const pesos = limitaPesos(seleccioInclusiva({ necessitats: ["recursos"] }), PESOS_BAIXOS);
    expect(pesos.accessibilitat).toBe(2);
  });

  it("tradueix les necessitats d'inclusió en pes per als indicadors que les recullen", () => {
    const seleccio = seleccioInclusiva({
      prioritats: ["economia", "descans", "neteja"],
      necessitats: ["nouvingut", "llengua", "sensorial"],
    });
    const pesos = limitaPesos(seleccio, PESOS_BAIXOS);
    expect(pesos.vidaSocial).toBe(2);
    expect(pesos.accessibilitat).toBe(2);
    expect(pesos.descans).toBe(2);
  });

  it("manté «No té necessitats específiques» com a opció exclusiva", () => {
    expect(seleccioVeiSchema.safeParse({ ...seleccioInclusiva(), necessitats: ["cap", "llengua"] }).success).toBe(false);
  });
});
