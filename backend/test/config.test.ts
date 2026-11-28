import { describe, expect, it } from "vitest";
import { createProvider } from "../src/ai/providers.js";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("fa servir valors per defecte quan no hi ha variables", () => {
    const config = loadConfig({});

    expect(config).toMatchObject({
      port: 3001,
      host: "0.0.0.0",
      corsOrigins: ["http://localhost:8081"],
      ai: { mode: "ia", provider: undefined, timeoutMs: 12_000 },
    });
  });

  it("tracta les variables buides com si no hi fossin", () => {
    const config = loadConfig({ PORT: "", HOST: "", AI_MODE: "", AI_PROVIDER: "", AI_API_KEY: " " });

    expect(config.port).toBe(3001);
    expect(config.host).toBe("0.0.0.0");
    expect(config.ai).toMatchObject({ mode: "ia", provider: undefined, apiKey: undefined });
  });

  it("separa els orígens CORS per comes", () => {
    const config = loadConfig({ CORS_ORIGINS: "http://localhost:8081, http://127.0.0.1:8081" });

    expect(config.corsOrigins).toEqual(["http://localhost:8081", "http://127.0.0.1:8081"]);
  });

  it("falla amb un missatge clar si el port no és vàlid", () => {
    expect(() => loadConfig({ PORT: "no-és-un-port" })).toThrow(/PORT/);
  });

  it("falla si AI_MODE no és ia ni reserva", () => {
    expect(() => loadConfig({ AI_MODE: "potser" })).toThrow(/AI_MODE/);
  });

  it("falla si el proveïdor no és un dels suportats", () => {
    expect(() => loadConfig({ AI_PROVIDER: "qualsevol" })).toThrow(/AI_PROVIDER/);
  });

  it("demana la clau si hi ha proveïdor i la IA està activada", () => {
    expect(() => loadConfig({ AI_PROVIDER: "anthropic" })).toThrow(/AI_API_KEY/);
    expect(() => loadConfig({ AI_PROVIDER: "anthropic", AI_MODE: "reserva" })).not.toThrow();
  });

  it("fa servir claude-opus-5-5 per defecte amb anthropic i demana el model amb openai", () => {
    expect(loadConfig({ AI_PROVIDER: "anthropic", AI_API_KEY: "clau" }).ai.model).toBe("claude-opus-5-5");
    expect(() => loadConfig({ AI_PROVIDER: "openai", AI_API_KEY: "clau" })).toThrow(/AI_MODEL/);
  });

  it("accepta un temps límit entre 1 i 60 s", () => {
    expect(loadConfig({ AI_TIMEOUT_MS: "8000" }).ai.timeoutMs).toBe(8000);
    expect(() => loadConfig({ AI_TIMEOUT_MS: "100" })).toThrow(/AI_TIMEOUT_MS/);
  });
});

describe("createProvider", () => {
  it("no en crea cap sense proveïdor o en mode reserva", () => {
    expect(createProvider(loadConfig({}).ai)).toBeNull();
    expect(
      createProvider(loadConfig({ AI_PROVIDER: "anthropic", AI_API_KEY: "clau", AI_MODE: "reserva" }).ai),
    ).toBeNull();
  });

  it("crea el proveïdor configurat amb el seu model", () => {
    const anthropic = createProvider(loadConfig({ AI_PROVIDER: "anthropic", AI_API_KEY: "clau" }).ai);
    const openai = createProvider(
      loadConfig({ AI_PROVIDER: "openai", AI_API_KEY: "clau", AI_MODEL: "model-x" }).ai,
    );

    expect([anthropic?.name, anthropic?.model]).toEqual(["anthropic", "claude-opus-5-5"]);
    expect([openai?.name, openai?.model]).toEqual(["openai", "model-x"]);
  });
});
