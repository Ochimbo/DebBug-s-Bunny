import { createApp } from "./app.js";
import { lanAddresses } from "./network.js";
import { createRuntime, loadDotEnv } from "./runtime.js";

async function main(): Promise<void> {
  loadDotEnv();
  const { config, content, ai, partida, vei, torns, simulador } = await createRuntime(process.env);

  const app = createApp({ content, corsOrigins: config.corsOrigins, ai, partida, vei, torns, simulador });
  app.listen(config.port, config.host, () => {
    const iaLabel = ai.provider ? `${ai.provider} · ${ai.model}` : `reserva (${ai.mode === "reserva" ? "AI_MODE=reserva" : "sense AI_PROVIDER"})`;
    console.log(
      `La Plaça API escoltant a http://localhost:${config.port} ` +
        `(${content.perfils.length} perfils, ${content.situacions.length} situacions, IA: ${iaLabel})`,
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
