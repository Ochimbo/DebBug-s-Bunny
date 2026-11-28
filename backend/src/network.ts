import os from "node:os";

/** Adreces IPv4 de la xarxa local, per saber quina URL posar a EXPO_PUBLIC_API_URL. */
export function lanAddresses(): string[] {
  return Object.values(os.networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address);
}
