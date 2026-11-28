import cors from "cors";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { z } from "zod";
import { impactesBaseSchema } from "./content/arbre.js";
import type { GameContent } from "./content/schemas.js";
import { MAX_PROPOSTA, MIN_PROPOSTA } from "./engine/proposta.js";
import { PartidaError, type PartidaService } from "./partida.js";
import type { AiStatus } from "./runtime.js";

const JSON_BODY_LIMIT = "16kb";
const MAX_ID_LENGTH = 100;
const MAX_LLAVOR = 2 ** 32;

export interface AppDeps {
  content: GameContent;
  corsOrigins: string[];
  ai: AiStatus;
  partida: PartidaService;
  /** Torns del mandat, per limitar la llargada de l'historial. */
  torns: number;
  /** Límit de peticions a `/api/decision` per adreça IP (per defecte, 30 per minut). */
  limitDecisions?: { finestraMs: number; max: number };
}

const LIMIT_DECISIONS = { finestraMs: 60_000, max: 30 };

/** Neteja el text del jugador: sense caràcters de control ni espais repetits, i com a molt 280 caràcters. */
export function netejaTextLliure(text: string): string {
  return text
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_PROPOSTA)
    .trim();
}

/** Límit simple de peticions per IP i finestra de temps, en memòria. */
function limitPeticions({ finestraMs, max }: { finestraMs: number; max: number }): RequestHandler {
  const comptadors = new Map<string, { inici: number; n: number }>();
  return (req, res, next) => {
    const ara = Date.now();
    const ip = req.ip ?? "desconeguda";
    const actual = comptadors.get(ip);
    const c = actual && ara - actual.inici < finestraMs ? actual : { inici: ara, n: 0 };
    c.n += 1;
    comptadors.set(ip, c);
    if (c.n > max) {
      res.status(429).json({ error: "Massa peticions seguides. Espera un moment i torna-ho a provar." });
      return;
    }
    next();
  };
}

/** Esquema de la partida que l'app envia a cada petició: `{ llavor, historial }`. */
function partidaSchema(content: GameContent, torns: number) {
  const profileIds = new Set(content.perfils.map((p) => p.id));
  const ajustos = z
    .record(z.string(), z.number().int().min(-1).max(1))
    .refine((value) => Object.keys(value).every((id) => profileIds.has(id)), {
      message: "hi ha un perfil desconegut",
    });
  return z.object({
    llavor: z.number().int().min(0).max(MAX_LLAVOR),
    historial: z
      .array(
        z.object({
          situacioId: z.string().min(1).max(MAX_ID_LENGTH),
          opcioId: z.string().min(1).max(MAX_ID_LENGTH),
          ajustos: ajustos.default({}),
          proposta: z
            .object({
              original: z.string().min(1).max(MAX_PROPOSTA),
              text: z.string().min(1).max(200),
              etiquetes: z.array(z.string().min(1).max(MAX_ID_LENGTH)).max(5),
              impactesBase: impactesBaseSchema,
            })
            .optional(),
        }),
      )
      .max(torns),
    propostes: z
      .record(
        z.string().max(MAX_ID_LENGTH),
        z.object({ intentsInvalids: z.number().int().min(0).max(10), bloquejada: z.boolean() }),
      )
      .optional(),
  });
}

/** Missatge per mostrar a l'app: només els textos dels errors, sense format de consola. */
function userMessage(error: z.ZodError): string {
  return error.issues
    .map((issue) => (issue.path.length > 0 ? `${issue.path.join(".")}: ${issue.message}` : issue.message))
    .join(" ");
}

/** Valida el cos, crida el servei i converteix els errors de partida en el codi HTTP que toca. */
function handler<T>(schema: z.ZodType<T>, run: (body: T) => unknown): RequestHandler {
  return async (req, res) => {
    const body = schema.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json({ error: userMessage(body.error) });
      return;
    }
    try {
      res.json(await run(body.data));
    } catch (error) {
      if (error instanceof PartidaError) {
        res.status(error.status).json({ error: error.message });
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

export function createApp({
  content,
  corsOrigins,
  ai,
  partida,
  torns,
  limitDecisions = LIMIT_DECISIONS,
}: AppDeps): express.Express {
  const app = express();
  app.disable("x-powered-by");
  // Expo Go (natiu) no envia Origin; la llista només afecta Expo web al navegador.
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  const partidaBody = partidaSchema(content, torns);
  const ambPartida = z.object({ partida: partidaBody });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, aiMode: ai.mode, aiProvider: ai.provider, aiModel: ai.model });
  });

  app.get("/api/game", (_req, res) => {
    res.json({
      ...content,
      propostes: partida.propostesDisponibles
        ? { disponible: true }
        : { disponible: false, motiu: "Les propostes lliures necessiten la IA, i ara no està activada." },
    });
  });

  /** Comença una partida (sense `partida`) o diu quina situació toca ara. */
  app.post(
    "/api/partida",
    handler(z.object({ partida: partidaBody.optional() }), (b) => partida.estat(b.partida)),
  );

  /** Decideix la situació que toca: una de les opcions (`opcioId`) o una proposta lliure (`freeText`). */
  app.post(
    "/api/decision",
    limitPeticions(limitDecisions),
    handler(
      z
        .object({
          partida: partidaBody,
          situacioId: z.string({ error: "Falta la situació." }).min(1).max(MAX_ID_LENGTH),
          opcioId: z.string().min(1).max(MAX_ID_LENGTH).optional(),
          freeText: z
            .preprocess(
              (v) => (typeof v === "string" ? netejaTextLliure(v) : v),
              z.string().min(MIN_PROPOSTA, `La proposta ha de tenir almenys ${MIN_PROPOSTA} caràcters.`),
            )
            .optional(),
        })
        .refine((b) => (b.opcioId === undefined) !== (b.freeText === undefined), {
          message: "Tria una opció o escriu una proposta.",
        }),
      (b) =>
        partida.decidir(
          b.partida,
          b.situacioId,
          b.opcioId !== undefined ? { opcioId: b.opcioId } : { freeText: b.freeText! },
        ),
    ),
  );

  /** Introducció de la situació que toca, si arriba per una decisió antiga. */
  app.post("/api/introduccio", handler(ambPartida, (b) => partida.introduccio(b.partida)));

  /** Camí de la partida acabada i què hauria passat amb les altres opcions. */
  app.post("/api/resum", handler(ambPartida, (b) => partida.resum(b.partida)));

  app.use((_req, res) => {
    res.status(404).json({ error: "No s'ha trobat la ruta" });
  });
  app.use(handleError);

  return app;
}
