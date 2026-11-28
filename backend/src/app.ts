import cors from "cors";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { z } from "zod";
import { IMPACT_INDICATOR_IDS, type GameContent } from "./content/schemas.js";
import { describeScenario, InvalidDecisionError, type Decide } from "./decision.js";
import { MAX_VALUE, MIN_VALUE } from "./engine/constants.js";
import type { AiStatus } from "./runtime.js";

const JSON_BODY_LIMIT = "16kb";
const MAX_ID_LENGTH = 100;

export interface AppDeps {
  content: GameContent;
  corsOrigins: string[];
  ai: AiStatus;
  decide: Decide;
}

const value = z.number().min(MIN_VALUE).max(MAX_VALUE);
/** Objecte amb un valor 0–100 obligatori per a cada id. */
function keysOf<K extends string>(ids: readonly K[]) {
  return z.object(Object.fromEntries(ids.map((id) => [id, value])) as Record<K, typeof value>);
}

/**
 * Cos de `POST /api/decision`: la situació i l'opció triada. No hi ha text lliure
 * (DECISIONS.md). L'estat és opcional: si no hi és, es parteix de l'inicial.
 */
function decisionBodySchema(content: GameContent) {
  return z.object({
    situacioId: z.string({ error: "Falta la situació." }).min(1).max(MAX_ID_LENGTH),
    opcioId: z.string({ error: "Tria una opció." }).min(1).max(MAX_ID_LENGTH),
    resposta: z.never({ error: "No hi ha text lliure: tria una de les opcions." }).optional(),
    estat: z
      .object({
        indicadors: keysOf(IMPACT_INDICATOR_IDS),
        satisfaccio: keysOf(content.perfils.map((p) => p.id)),
      })
      .optional(),
  });
}

/** Missatge per mostrar a l'app: només els textos dels errors, sense format de consola. */
function userMessage(error: z.ZodError): string {
  return error.issues
    .map((issue) => (issue.path.length > 0 ? `${issue.path.join(".")}: ${issue.message}` : issue.message))
    .join(" ");
}

function decisionHandler(content: GameContent, decide: Decide): RequestHandler {
  const bodySchema = decisionBodySchema(content);
  return async (req, res) => {
    const body = bodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: userMessage(body.error) });
      return;
    }
    const { situacioId, opcioId, estat } = body.data;
    const scenario = content.situacions.find((s) => s.id === situacioId);
    if (!scenario) {
      res.status(404).json({ error: `No existeix la situació «${situacioId}».` });
      return;
    }
    const option = scenario.opcions.find((o) => o.id === opcioId);
    if (!option) {
      res.status(404).json({ error: `La situació «${situacioId}» no té l'opció «${opcioId}».` });
      return;
    }
    try {
      res.json(await decide({ situacio: describeScenario(scenario), resposta: option.text, estat }));
    } catch (error) {
      if (error instanceof InvalidDecisionError) {
        res.status(400).json({ error: error.message });
        return;
      }
      throw error;
    }
  };
}

/** Error d'express.json quan el cos no és JSON vàlid. */
const isMalformedJson = (error: unknown): boolean =>
  typeof error === "object" && error !== null && (error as { type?: unknown }).type === "entity.parse.failed";

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (isMalformedJson(error)) {
    res.status(400).json({ error: "El cos de la petició no és JSON vàlid." });
    return;
  }
  console.error("[api] error no controlat:", error);
  res.status(500).json({ error: "Error intern del servidor" });
};

export function createApp({ content, corsOrigins, ai, decide }: AppDeps): express.Express {
  const app = express();
  app.disable("x-powered-by");
  // Expo Go (natiu) no envia Origin; la llista només afecta Expo web al navegador.
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, aiMode: ai.mode, aiProvider: ai.provider, aiModel: ai.model });
  });

  app.get("/api/game", (_req, res) => {
    res.json(content);
  });

  app.post("/api/decision", decisionHandler(content, decide));

  app.use((_req, res) => {
    res.status(404).json({ error: "No s'ha trobat la ruta" });
  });
  app.use(handleError);

  return app;
}
