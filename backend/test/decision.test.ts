import { describe, expect, it } from "vitest";
import type { ReactionsService } from "../src/ai/reactions.js";
import { buildFallbackOutput } from "../src/ai/reactions.js";
import type { GameContent } from "../src/content/schemas.js";
import { createDecider, InvalidDecisionError, MAX_RESPOSTA_LENGTH } from "../src/decision.js";
import { exampleOutput, INDICATORS, PROFILES } from "./fixtures.js";

const CONTENT: GameContent = { perfils: PROFILES, indicadors: INDICATORS, situacions: [] };

function reactionsReturning(result: Awaited<ReturnType<ReactionsService["request"]>>) {
  const calls: Array<{ situacio: string; resposta: string }> = [];
  const service: ReactionsService = {
    request: async (input) => {
      calls.push(input);
      return result;
    },
  };
  return { service, calls };
}

describe("decide", () => {
  it("combina la resposta de la IA amb el motor", async () => {
    const { service, calls } = reactionsReturning({ source: "ia", sortida: exampleOutput(), intents: 1 });
    const decide = createDecider({ content: CONTENT, reactions: service });

    const result = await decide({ situacio: " Soroll ", resposta: " Tancar a les 22 h " });

    expect(calls).toEqual([{ situacio: "Soroll", resposta: "Tancar a les 22 h" }]);
    expect(result.source).toBe("ia");
    expect(result).not.toHaveProperty("motiuReserva");
    expect(result.consequencia).toBe(exampleOutput().consequencia);
    expect(result.reaccions.map((r) => [r.perfil, r.nom, r.ajust, r.satisfaccio.canvi])).toEqual([
      ["veina", "Nom veina", 0, 25],
      ["jove", "Nom jove", 0, -20],
      ["comerciant", "Nom comerciant", -1, -30],
      ["gran", "Nom gran", 1, 45],
      ["mobilitatReduida", "Nom mobilitatReduida", 0, 25],
    ]);
    expect(result.reaccions[0]?.opinio).toBe("Opinió de veina.");
    expect(result.indicadors.despres.descans).toBe(60);
    expect(result.convivencia.despres.valor).toBe(35);
    expect(result.estat.satisfaccio.gran).toBe(95);
  });

  it("parteix de l'estat que li passen", async () => {
    const { service } = reactionsReturning({ source: "ia", sortida: exampleOutput(), intents: 1 });
    const decide = createDecider({ content: CONTENT, reactions: service });
    const first = await decide({ situacio: "Soroll", resposta: "Tancar a les 22 h" });

    const second = await decide({ situacio: "Soroll", resposta: "Tancar a les 22 h", estat: first.estat });

    expect(second.indicadors.abans).toEqual(first.indicadors.despres);
    expect(second.estat.indicadors.descans).toBe(70);
  });

  it("indica que és una resposta de reserva i no canvia res", async () => {
    const { service } = reactionsReturning({
      source: "reserva",
      motiu: "sense-proveidor",
      sortida: buildFallbackOutput(PROFILES),
    });
    const decide = createDecider({ content: CONTENT, reactions: service });

    const result = await decide({ situacio: "Soroll", resposta: "Tancar a les 22 h" });

    expect(result).toMatchObject({ source: "reserva", motiuReserva: "sense-proveidor" });
    expect(result.reaccions.every((r) => r.satisfaccio.canvi === 0)).toBe(true);
    expect(result.convivencia.despres.valor).toBe(50);
  });

  it("rebutja una resposta buida o massa llarga sense cridar la IA", async () => {
    const { service, calls } = reactionsReturning({ source: "ia", sortida: exampleOutput(), intents: 1 });
    const decide = createDecider({ content: CONTENT, reactions: service });

    await expect(decide({ situacio: "Soroll", resposta: "   " })).rejects.toThrow(InvalidDecisionError);
    await expect(
      decide({ situacio: "Soroll", resposta: "a".repeat(MAX_RESPOSTA_LENGTH + 1) }),
    ).rejects.toThrow(/280/);
    expect(calls).toHaveLength(0);
  });
});
