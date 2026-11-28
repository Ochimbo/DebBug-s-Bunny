import { describe, expect, it } from "vitest";
import { createOrtografia, paraulesDe } from "../src/ai/ortografia.js";
import type { LlmProvider, LlmRequest } from "../src/ai/providers.js";
import { createReactionsService, TEMPERATURA_OPINIONS } from "../src/ai/reactions.js";
import type { AiOutput } from "../src/ai/schema.js";
import { exampleOutput, PROFILES } from "./fixtures.js";

/** Diccionari real (Hunspell + dictionary-ca), amb els noms dels personatges com a excepcions. */
const ortografia = createOrtografia({ excepcions: PROFILES.map((p) => p.nom) });

const ambOpinio = (opinio: string): AiOutput => {
  const sortida = exampleOutput({
    interpretacio: "Proposa netejar la font avui mateix.",
    consequencia: "La font torna a estar neta al migdia.",
  });
  return {
    ...sortida,
    reaccions: sortida.reaccions.map((r, i) => ({ ...r, opinio: i === 0 ? opinio : "Ja m'està bé, la plaça queda més neta." })),
  };
};

const CORRECTA = ambOpinio("M'alegro que l'hagin netejat tan aviat. Ja era hora!");
const AMB_ERROR = ambOpinio("M'alcreto que l'hagin netejat tan aviat.");
const AMB_DOS_ERRORS = ambOpinio("M'alcreto molt, és xupitxurri.");

function fakeProvider(answers: AiOutput[]): LlmProvider & { calls: LlmRequest[] } {
  const calls: LlmRequest[] = [];
  return {
    name: "fals",
    model: "fals",
    calls,
    complete(request) {
      calls.push(request);
      return Promise.resolve(JSON.stringify(answers[Math.min(calls.length, answers.length) - 1]));
    },
  };
}

function service(provider: LlmProvider, warnings: string[] = []) {
  return createReactionsService({
    provider,
    mode: "ia",
    profiles: PROFILES,
    systemPrompt: "PROMPT",
    timeoutMs: 1000,
    ortografia,
    logger: { warn: (m) => warnings.push(m) },
  });
}

const INPUT = { situacio: "Grafits a la font", resposta: "Netejar la font" };

describe("paraulesDe", () => {
  it("separa les paraules i manté els apòstrofs, els guionets i la ela geminada", () => {
    expect(paraulesDe("M’alegro, digueu-me-ho a les 23 h: instal·la-ho!")).toEqual([
      "M'alegro",
      "digueu-me-ho",
      "a",
      "les",
      "h",
      "instal·la-ho",
    ]);
  });
});

describe("verificació ortogràfica (diccionari català)", () => {
  it("accepta català correcte i col·loquial, els noms dels personatges, els llocs i els números", async () => {
    const textos = [
      "M'alegro molt! Em sap greu, però no hi ha dret. Ja era hora, home.",
      "La Núria, l'Arnau, la Carme, la Rosa i en Jordi van a la Paeria de Lleida a les 23 h.",
      "Ostres, quin finde! N'hi ha 300 a la vorera i l'AMPA s'ho mira.",
    ];
    expect(await ortografia.paraulesDubtoses(textos)).toEqual([]);
  });

  it("detecta les paraules inexistents", async () => {
    expect(await ortografia.paraulesDubtoses(["M'alcreto que l'hagin netejat."])).toEqual(["M'alcreto"]);
  });

  it("si no es pot carregar el diccionari, no revisa res i ho apunta", async () => {
    const avisos: string[] = [];
    const sense = createOrtografia({
      comprovador: () => Promise.reject(new Error("no hi és")),
      logger: { warn: (m) => avisos.push(m) },
    });
    expect(await sense.paraulesDubtoses(["M'alcreto"])).toEqual([]);
    expect(avisos[0]).toContain("no s'ha pogut carregar el diccionari");
  });
});

describe("servei de reaccions amb verificació ortogràfica", () => {
  it("un text correcte: una sola crida, amb temperatura 0,5", async () => {
    const provider = fakeProvider([CORRECTA]);

    const result = await service(provider).request(INPUT);

    expect(result).toMatchObject({ source: "ia", intents: 1, sortida: CORRECTA });
    expect(provider.calls).toHaveLength(1);
    expect(provider.calls[0]?.temperature).toBe(TEMPERATURA_OPINIONS);
    expect(TEMPERATURA_OPINIONS).toBeLessThanOrEqual(0.5);
  });

  it("amb «m'alcreto»: un reintent que diu quines paraules ha de corregir, i es queda la corregida", async () => {
    const provider = fakeProvider([AMB_ERROR, CORRECTA]);

    const result = await service(provider).request(INPUT);

    expect(result).toMatchObject({ source: "ia", intents: 2, sortida: CORRECTA });
    expect(provider.calls).toHaveLength(2);
    const correccio = provider.calls[1]?.messages.at(-1)?.content ?? "";
    expect(correccio).toContain("Corregeix aquestes paraules");
    expect(correccio).toContain("M'alcreto");
  });

  it("si continua malament: no hi ha més reintents, es manté la resposta i s'apunten les paraules al registre", async () => {
    const warnings: string[] = [];
    const provider = fakeProvider([AMB_DOS_ERRORS, AMB_ERROR]);

    const result = await service(provider, warnings).request(INPUT);

    expect(provider.calls).toHaveLength(2);
    // Es queda la que té menys paraules dubtoses i la partida continua amb la IA, no amb la reserva.
    expect(result).toMatchObject({ source: "ia", sortida: AMB_ERROR });
    expect(warnings.at(-1)).toContain("per revisar: M'alcreto");
  });
});
