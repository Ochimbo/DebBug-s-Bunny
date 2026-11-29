import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "vitest";

const SRC = import.meta.dirname;
const COLOR_HEX = /#[0-9A-Fa-f]{3}(?:[0-9A-Fa-f]{3})?(?:[0-9A-Fa-f]{2})?\b/g;

function fitxers(dir: string): string[] {
  return readdirSync(dir).flatMap((nom) => {
    const ruta = path.join(dir, nom);
    if (statSync(ruta).isDirectory()) return fitxers(ruta);
    return /\.(ts|tsx)$/.test(nom) && !nom.endsWith(".test.ts") ? [ruta] : [];
  });
}

describe("paleta de colors", () => {
  it("tots els colors són a theme.ts: cap component no escriu colors a mà", () => {
    const infractors = fitxers(SRC)
      .filter((f) => path.basename(f) !== "theme.ts")
      .flatMap((f) => {
        const trobats = readFileSync(f, "utf8").match(COLOR_HEX) ?? [];
        return trobats.map((color) => `${path.relative(SRC, f)}: ${color}`);
      });
    assert.deepEqual(infractors, [], "Afegeix el color a theme.ts (paleta, colors o ilustracio) i fes-lo servir pel nom.");
  });
});

describe("tipografia", () => {
  it("cap component no escriu mides de lletra ni famílies a mà: es fa servir `tipus`", () => {
    const infractors = fitxers(SRC)
      .filter((f) => path.basename(f) !== "theme.ts")
      .flatMap((f) =>
        readFileSync(f, "utf8")
          .split("\n")
          .map((linia, i) => ({ linia, num: i + 1 }))
          // Una mida numèrica fixa o una família no provinent de l'escala `tipus`.
          .filter(
            ({ linia }) =>
              /fontSize\s*:\s*\d/.test(linia) ||
              /fontSize\s*=\s*\{\s*\d/.test(linia) ||
              /fontFamily\s*:/.test(linia) ||
              /fontFamily\s*=\s*\{\s*(?!tipus\.)/.test(linia),
          )
          .map(({ num }) => `${path.relative(SRC, f)}:${num}`),
      );
    assert.deepEqual(infractors, [], "Fes servir un estil de `tipus` de theme.ts (p. ex. ...tipus.cos).");
  });
});
