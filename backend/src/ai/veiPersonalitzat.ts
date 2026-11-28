import {
  descriuSeleccioVei,
  limitaPesos,
  rolVei,
  VEI_PERSONALITZAT_ID,
  veiGeneratSchema,
  veiPersonalitzatSchema,
  type SeleccioVei,
  type VeiPersonalitzat,
} from "../content/veiPersonalitzat.js";
import { neutralizeDelimiters } from "./prompt.js";
import type { LlmProvider } from "./providers.js";
import { completeWithTimeout, MAX_ATTEMPTS } from "./reactions.js";
import { extractJson } from "./schema.js";

export interface VeiService {
  readonly disponible: boolean;
  request(seleccio: SeleccioVei): Promise<VeiPersonalitzat | null>;
}

export function createVeiService({ provider, systemPrompt, timeoutMs }: {
  provider: LlmProvider | null;
  systemPrompt: string;
  timeoutMs: number;
}): VeiService {
  return {
    disponible: provider !== null,
    async request(seleccio) {
      if (!provider) return null;
      const dades = [
        "<seleccio_vei>",
        neutralizeDelimiters(JSON.stringify(descriuSeleccioVei(seleccio), null, 2)),
        "</seleccio_vei>",
      ].join("\n");

      for (let intent = 0; intent < MAX_ATTEMPTS; intent++) {
        const recordatori = intent === 0 ? "" :
          "\nLa resposta anterior no era vàlida. Revisa els camps, els límits, la franja d'edat i l'ordre exacte de les prioritats.";
        let resposta: string;
        try {
          resposta = await completeWithTimeout(provider, systemPrompt, [
            { role: "user", content: dades + recordatori },
          ], timeoutMs);
        } catch {
          return null;
        }
        const json = extractJson(resposta);
        if (!json.ok) continue;
        const generat = veiGeneratSchema.safeParse(json.value);
        if (!generat.success) continue;

        const { detalls, ...fitxa } = generat.data;
        const vei = veiPersonalitzatSchema.safeParse({
          ...fitxa,
          id: VEI_PERSONALITZAT_ID,
          nom: seleccio.nom,
          rol: rolVei(seleccio),
          emoji: "🙂",
          pesos: limitaPesos(seleccio, fitxa.pesos),
          personalitzat: { seleccio, detalls },
        });
        if (vei.success) return vei.data;
      }
      return null;
    },
  };
}
