import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("fa servir valors per defecte quan no hi ha variables", () => {
    const config = loadConfig({});

    expect(config).toMatchObject({
      port: 3001,
      host: "0.0.0.0",
      corsOrigins: ["http://localhost:8081"],
      aiMode: "ia",
    });
  });

  it("tracta les variables buides com si no hi fossin", () => {
    const config = loadConfig({ PORT: "", HOST: "", AI_MODE: "" });

    expect(config.port).toBe(3001);
    expect(config.host).toBe("0.0.0.0");
    expect(config.aiMode).toBe("ia");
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
});
