import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import type { AiMode } from "./config.js";
import type { GameContent } from "./content/schemas.js";

const JSON_BODY_LIMIT = "16kb";

export interface AppDeps {
  content: GameContent;
  corsOrigins: string[];
  aiMode: AiMode;
}

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error("[api] error no controlat:", error);
  res.status(500).json({ error: "Error intern del servidor" });
};

export function createApp({ content, corsOrigins, aiMode }: AppDeps): express.Express {
  const app = express();
  app.disable("x-powered-by");
  // Expo Go (natiu) no envia Origin; la llista només afecta Expo web al navegador.
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, aiMode });
  });

  app.get("/api/game", (_req, res) => {
    res.json(content);
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "No s'ha trobat la ruta" });
  });
  app.use(handleError);

  return app;
}
