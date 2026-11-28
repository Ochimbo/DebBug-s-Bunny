import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { alternaNecessitat, alternaOpcio, LIMITS_TRIA, mouPrioritat, nomAleatori, nomValid } from "./veiPersonalitzat.ts";

describe("assistent del veí", () => {
  it("accepta noms amb diacrítics i apòstrofs i permet triar-ne un altre a l'atzar", () => {
    assert.equal(nomValid("  Núria d'Àger ", 48), true);
    assert.equal(nomValid("", 48), false);
    assert.equal(nomValid("<Marc>", 48), false);
    assert.equal(nomValid("Marc", 3), false);
    const nom = nomAleatori("");
    assert.ok(nomValid(nom, 48));
    assert.notEqual(nomAleatori(nom), nom);
  });

  it("limita les seleccions i desa les prioritats en l'ordre triat", () => {
    const tria = ["descans", "seguretat", "mobilitat"];
    assert.deepEqual(alternaOpcio(tria, "neteja", LIMITS_TRIA.prioritats), tria);
    assert.deepEqual(mouPrioritat(tria, 1, -1), ["seguretat", "descans", "mobilitat"]);
    assert.deepEqual(mouPrioritat(tria, 2, 1), tria);
    assert.deepEqual(alternaOpcio(tria, "seguretat", LIMITS_TRIA.prioritats), ["descans", "mobilitat"]);
  });

  it("tracta l'absència de necessitats com una opció exclusiva", () => {
    assert.deepEqual(alternaNecessitat(["soroll"], "cap"), ["cap"]);
    assert.deepEqual(alternaNecessitat(["cap"], "soroll"), ["soroll"]);
    assert.deepEqual(alternaNecessitat(["soroll"], "accessible"), ["soroll", "accessible"]);
    assert.deepEqual(alternaNecessitat(["cap"], "cap"), []);
  });
});
