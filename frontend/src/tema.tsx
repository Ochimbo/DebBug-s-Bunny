import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { StyleSheet } from "react-native";
import { type ColorsTema, temaClar, temaFosc } from "./theme";

/** Mode de l'app. Per defecte és «clar»; la persona el pot canviar des del menú. */
export type PreferenciaTema = "clar" | "fosc";

/** Clau on es desa la preferència al dispositiu. */
const CLAU_PREFERENCIA = "la-placa:tema";

interface Tema {
  colors: ColorsTema;
  esFosc: boolean;
  preferencia: PreferenciaTema;
  setPreferencia: (preferencia: PreferenciaTema) => void;
}

const TemaContext = createContext<Tema>({
  colors: temaClar,
  esFosc: false,
  preferencia: "clar",
  setPreferencia: () => undefined,
});

const esPreferencia = (valor: unknown): valor is PreferenciaTema => valor === "clar" || valor === "fosc";

/**
 * Dona el tema a tota l'app. Comença en mode clar i, si la persona n'havia triat un altre en aquest
 * dispositiu, el recupera en obrir l'app. Cada canvi es desa al dispositiu.
 */
export function ProveidorTema({ children }: { children: ReactNode }) {
  const [preferencia, setPreferenciaEstat] = useState<PreferenciaTema>("clar");
  const [carregada, setCarregada] = useState(false);

  // Recupera la preferència desada. Si no n'hi ha o no es pot llegir, es queda en mode clar.
  useEffect(() => {
    let viu = true;
    AsyncStorage.getItem(CLAU_PREFERENCIA)
      .then((desada) => {
        if (viu && esPreferencia(desada)) setPreferenciaEstat(desada);
      })
      .catch(() => undefined)
      .finally(() => {
        if (viu) setCarregada(true);
      });
    return () => {
      viu = false;
    };
  }, []);

  const setPreferencia = useCallback((nova: PreferenciaTema) => {
    setPreferenciaEstat(nova);
    AsyncStorage.setItem(CLAU_PREFERENCIA, nova).catch(() => undefined);
  }, []);

  const esFosc = preferencia === "fosc";
  const valor = useMemo(
    () => ({ colors: esFosc ? temaFosc : temaClar, esFosc, preferencia, setPreferencia }),
    [esFosc, preferencia, setPreferencia],
  );

  // Espera la preferència desada (és immediat) per no mostrar un instant el mode equivocat.
  if (!carregada) return null;
  return <TemaContext.Provider value={valor}>{children}</TemaContext.Provider>;
}

/** El tema actiu: els colors i si és fosc. */
export function useTema(): Tema {
  return useContext(TemaContext);
}

/** La forma que accepta `StyleSheet.create` (un objecte de noms a estils). */
type EstilsBase = Parameters<typeof StyleSheet.create>[0];

/**
 * Crea un hook d'estils que depèn dels colors del tema. Els estils es creen un cop per tema i es
 * reaprofiten. Ús: `const useStyles = creaEstils((colors) => ({ ... }))` i, dins del component,
 * `const styles = useStyles();`.
 */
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
