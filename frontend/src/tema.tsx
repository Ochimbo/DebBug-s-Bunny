import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { StyleSheet, useColorScheme } from "react-native";
import { type ColorsTema, temaClar, temaFosc } from "./theme";

/** «sistema» segueix el mode del mòbil; «clar» i «fosc» el forcen. */
export type PreferenciaTema = "sistema" | "clar" | "fosc";

interface Tema {
  colors: ColorsTema;
  esFosc: boolean;
  preferencia: PreferenciaTema;
  setPreferencia: (preferencia: PreferenciaTema) => void;
}

const TemaContext = createContext<Tema>({
  colors: temaClar,
  esFosc: false,
  preferencia: "sistema",
  setPreferencia: () => undefined,
});

/** Dona el tema a tota l'app. Per defecte segueix el mode clar o fosc del mòbil. */
export function ProveidorTema({ children }: { children: ReactNode }) {
  const sistema = useColorScheme();
  const [preferencia, setPreferencia] = useState<PreferenciaTema>("sistema");
  const esFosc = preferencia === "sistema" ? sistema === "dark" : preferencia === "fosc";
  const valor = useMemo(
    () => ({ colors: esFosc ? temaFosc : temaClar, esFosc, preferencia, setPreferencia }),
    [esFosc, preferencia],
  );
  return <TemaContext.Provider value={valor}>{children}</TemaContext.Provider>;
}

/** El tema actiu: els colors i si és fosc. */
export function useTema(): Tema {
  return useContext(TemaContext);
}

/**
 * Crea un hook d'estils que depèn dels colors del tema. Els estils es creen un cop per tema i es
 * reaprofiten. Ús: `const useStyles = creaEstils((colors) => ({ ... }))` i, dins del component,
 * `const styles = useStyles();`.
 */
/** La forma que accepta `StyleSheet.create` (un objecte de noms a estils). */
type EstilsBase = Parameters<typeof StyleSheet.create>[0];

export function creaEstils<S extends EstilsBase>(fabrica: (colors: ColorsTema) => S & EstilsBase): () => Readonly<S> {
  const memoria = new Map<ColorsTema, Readonly<S>>();
  return function useStyles() {
    const { colors } = useTema();
    const desats = memoria.get(colors);
    if (desats) return desats;
    const estils = StyleSheet.create(fabrica(colors));
    memoria.set(colors, estils);
    return estils;
  };
}
