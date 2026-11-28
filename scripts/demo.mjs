// Engega el joc perquè es pugui jugar des de qualsevol xarxa: `npm run demo` des de l'arrel.
//
// Obre dos túnels ràpids de Cloudflare (sense compte), un per al backend (port 3001) i un per a l'app
// (Metro, port 8081), i engega el backend i l'app apuntant-hi. Cal `cloudflared` instal·lat.
// L'ordinador ha d'estar encès i connectat mentre dura la demo. Les adreces canvien a cada execució.
//
// Mentre està en marxa, qualsevol persona amb l'enllaç pot jugar i gastar la quota de la IA.
// Atura-ho (Ctrl+C) quan acabis.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const BACKEND_PORT = 3001;
const APP_PORT = 8081;
const URL_TUNEL = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;
const ESPERA_TUNEL_MS = 30_000;
const fills = [];

function cloudflared() {
  const local = path.join(homedir(), ".local", "bin", "cloudflared");
  if (existsSync(local)) return local;
  const trobat = spawnSync("cloudflared", ["--version"], { stdio: "ignore", shell: process.platform === "win32" });
  if (trobat.status === 0) return "cloudflared";
  console.error(
    [
      "Cal instal·lar cloudflared:",
      "  Linux:   mkdir -p ~/.local/bin && curl -fsSL -o ~/.local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x ~/.local/bin/cloudflared",
      "  macOS:   brew install cloudflared",
      "  Windows: winget install --id Cloudflare.cloudflared",
    ].join("\n"),
  );
  process.exit(1);
}

function engega(ordre, args, opcions = {}) {
  const fill = spawn(ordre, args, { shell: process.platform === "win32", ...opcions });
  fills.push(fill);
  return fill;
}

/** Obre un túnel cap a un port local i retorna la seva adreça pública. */
function tunel(binari, port) {
  return new Promise((resolve, reject) => {
    const fill = engega(binari, ["tunnel", "--no-autoupdate", "--url", `http://localhost:${port}`]);
    const temps = setTimeout(() => reject(new Error(`El túnel del port ${port} no ha arrencat.`)), ESPERA_TUNEL_MS);
    const llegeix = (dades) => {
      const url = String(dades).match(URL_TUNEL)?.[0];
      if (url) {
        clearTimeout(temps);
        resolve(url);
      }
    };
    fill.stdout.on("data", llegeix);
    fill.stderr.on("data", llegeix);
    fill.on("exit", (codi) => reject(new Error(`El túnel del port ${port} s'ha aturat (codi ${codi}).`)));
  });
}

function atura() {
  for (const fill of fills) fill.kill();
}
process.on("SIGINT", () => {
  atura();
  process.exit(0);
});
process.on("exit", atura);

const binari = cloudflared();
console.log("▶ Obrint els túnels…");
const [api, app] = await Promise.all([tunel(binari, BACKEND_PORT), tunel(binari, APP_PORT)]);

console.log("▶ Engegant el backend…");
engega("npm", ["--prefix", "backend", "run", "start"], {
  cwd: ROOT,
  stdio: "inherit",
  // L'entorn mana sobre backend/.env: hi afegim l'adreça pública de l'app perquè la web pugui cridar l'API.
  env: { ...process.env, CORS_ORIGINS: `http://localhost:${APP_PORT},${app}` },
});

console.log("▶ Engegant l'app…");
// Mode producció i codi comprimit: pel túnel, el paquet de desenvolupament es nota molt més lent.
// `npm run demo -- --dev` el manté en mode desenvolupament (refresc automàtic i avisos).
const MODE_APP = process.argv.includes("--dev") ? [] : ["--no-dev", "--minify"];
engega("npx", ["expo", "start", "--port", String(APP_PORT), ...MODE_APP], {
  cwd: path.join(ROOT, "frontend"),
  stdio: "inherit",
  env: { ...process.env, EXPO_PUBLIC_API_URL: api, EXPO_PACKAGER_PROXY_URL: app },
});

console.log(
  [
    "",
    "════════════════════════════════════════════════════════════",
    `  Juga des del navegador de qualsevol mòbil: ${app}`,
    "  Amb Expo Go: escaneja el codi QR que surt a sota.",
    `  API: ${api}`,
    "  Ctrl+C per aturar-ho tot.",
    "════════════════════════════════════════════════════════════",
    "",
  ].join("\n"),
);
