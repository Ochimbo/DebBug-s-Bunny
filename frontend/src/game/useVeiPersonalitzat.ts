import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import type { OpcionsVei, VeiPersonalitzat } from "../api/types";
import { esVeiPersonalitzat } from "./veiPersonalitzat";

const CLAU_VEI = "la-placa:vei-personalitzat";

/** Una única fitxa local. L'edició substitueix la fitxa només quan s'ha pogut desar. */
export function useVeiPersonalitzat(opcions?: OpcionsVei) {
  const [vei, setVei] = useState<VeiPersonalitzat>();
  const [carregant, setCarregant] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let viu = true;
    AsyncStorage.getItem(CLAU_VEI)
      .then((text) => {
        if (!viu || text === null) return;
        const desat: unknown = JSON.parse(text);
        if (!esVeiPersonalitzat(desat, opcions)) throw new Error();
        setVei(desat);
      })
      .catch(() => {
        if (viu) setError("No s'ha pogut recuperar el veí desat al dispositiu.");
      })
      .finally(() => {
        if (viu) setCarregant(false);
      });
    return () => { viu = false; };
  }, [opcions]);

  async function desa(fitxa: VeiPersonalitzat) {
    try {
      await AsyncStorage.setItem(CLAU_VEI, JSON.stringify(fitxa));
    } catch {
      throw new Error("No s'ha pogut desar el veí al dispositiu. Torna-ho a provar.");
    }
    setVei(fitxa);
    setError(undefined);
  }

  async function elimina() {
    try {
      await AsyncStorage.removeItem(CLAU_VEI);
    } catch {
      throw new Error("No s'ha pogut eliminar el veí del dispositiu. Torna-ho a provar.");
    }
    setVei(undefined);
    setError(undefined);
  }

  return { vei, carregant, error, desa, elimina };
}
