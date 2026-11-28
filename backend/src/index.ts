import { existsSync } from "node:fs";
import path from "node:path";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { loadContent } from "./content/loadContent.js";
import { lanAddresses } from "./network.js";

const BACKEND_DIR = path.resolve(import.meta.dirname, "..");
const ENV_FILE = path.join(BACKEND_DIR, ".env");
const DEFAULT_CONTENT_DIR = path.resolve(BACKEND_DIR, "../content");

async function main(): Promise<void> {
  if (existsSync(ENV_FILE)) {
    process.loadEnvFile(ENV_FILE);
  }
  const config = loadConfig(process.env);
  const contentDir = config.contentDir
    ? path.resolve(BACKEND_DIR, config.contentDir)
    : DEFAULT_CONTENT_DIR;
  const content = await loadContent(contentDir);

  const app = createApp({ content, corsOrigins: config.corsOrigins, aiMode: config.aiMode });
  app.listen(config.port, config.host, () => {
    console.log(
      `La Plaça API escoltant a http://localhost:${config.port} ` +
        `(${content.perfils.length} perfils, ${content.situacions.length} situacions, IA: ${config.aiMode})`,
    );
    for (const ip of lanAddresses()) {
      console.log(`  Des del mòbil: EXPO_PUBLIC_API_URL=http://${ip}:${config.port}`);
    }
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
