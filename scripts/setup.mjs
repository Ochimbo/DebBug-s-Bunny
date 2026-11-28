// Instal·la tot el que cal per treballar amb el projecte: `npm run setup` des de l'arrel.
//
// - Comprova la versió de Node.
// - Instal·la les dependències exactes del backend i de l'app (`npm ci`, a partir dels
//   package-lock.json). És l'equivalent del `pip install -r requirements.txt` de Python.
// - Crea backend/.env a partir de backend/.env.example si encara no existeix.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const MIN_NODE = [20, 12];
const PACKAGES = ["backend", "frontend"];

function checkNode() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  const ok = major > MIN_NODE[0] || (major === MIN_NODE[0] && minor >= MIN_NODE[1]);
  if (!ok) {
    console.error(`Cal Node ${MIN_NODE.join(".")} o més nou; tens ${process.versions.node}.`);
    process.exit(1);
  }
}

function install(dir) {
  console.log(`\n▶ Instal·lant les dependències de ${dir}/ …`);
  // `shell: true` perquè a Windows npm és npm.cmd.
  const result = spawnSync("npm", ["ci", "--no-audit", "--no-fund"], {
    cwd: path.join(ROOT, dir),
    stdio: "inherit",
    shell: true,
  });
  if (result.status !== 0) {
    console.error(`\n✖ Ha fallat la instal·lació de ${dir}/.`);
    process.exit(result.status ?? 1);
  }
}

function createEnv() {
  const env = path.join(ROOT, "backend", ".env");
  if (existsSync(env)) {
    console.log("\n✔ backend/.env ja existeix; no el toco.");
    return;
  }
  copyFileSync(path.join(ROOT, "backend", ".env.example"), env);
  console.log("\n✔ Creat backend/.env a partir de l'exemple (sense clau d'IA: el joc fa servir la reserva).");
}

checkNode();
for (const dir of PACKAGES) install(dir);
createEnv();
console.log("\n✔ Tot a punt. Engega-ho amb `npm run dev:backend` i, en un altre terminal, `npm run dev:app`.");
