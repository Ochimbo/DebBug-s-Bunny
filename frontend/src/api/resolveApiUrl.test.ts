// S'executa amb el test runner de Node: `npm test` (Node 22.18+ executa TypeScript directament).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveApiUrl } from "./resolveApiUrl.ts";

describe("resolveApiUrl", () => {
  it("fa servir EXPO_PUBLIC_API_URL si està definida, encara que Expo doni una altra IP", () => {
    const url = resolveApiUrl({
      envUrl: "http://192.168.1.50:3001",
      expoHostUri: "10.60.217.74:8081",
    });

    assert.equal(url, "http://192.168.1.50:3001");
  });

  it("treu la barra final de EXPO_PUBLIC_API_URL", () => {
    assert.equal(resolveApiUrl({ envUrl: "http://exemple.cat:3001/" }), "http://exemple.cat:3001");
  });

  it("ignora una EXPO_PUBLIC_API_URL buida", () => {
    const url = resolveApiUrl({ envUrl: "  ", expoHostUri: "10.60.217.74:8081" });

    assert.equal(url, "http://10.60.217.74:3001");
  });

  it("dedueix la IP de l'adreça d'Expo Go i hi posa el port del backend", () => {
    assert.equal(resolveApiUrl({ expoHostUri: "10.60.217.74:8081" }), "http://10.60.217.74:3001");
  });

  it("accepta una adreça d'Expo amb camí", () => {
    assert.equal(
      resolveApiUrl({ expoHostUri: "192.168.0.12:8081/--/inici" }),
      "http://192.168.0.12:3001",
    );
  });

  it("respecta un port de backend diferent", () => {
    assert.equal(
      resolveApiUrl({ expoHostUri: "10.0.0.5:8081", port: 4000 }),
      "http://10.0.0.5:4000",
    );
  });

  it("no endevina res en mode túnel: el backend no hi és", () => {
    assert.equal(resolveApiUrl({ expoHostUri: "abc123-anonymous-8081.exp.direct" }), undefined);
  });

  it("a la versió web fa servir el servidor de la pàgina", () => {
    assert.equal(resolveApiUrl({ webHostname: "localhost" }), "http://localhost:3001");
  });

  it("retorna undefined si no hi ha cap pista", () => {
    assert.equal(resolveApiUrl({}), undefined);
  });
});
