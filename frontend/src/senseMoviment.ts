import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** True si la persona té activada l'opció del sistema de reduir el moviment: llavors no s'anima res. */
export function useSenseMoviment(): boolean {
  const [reduir, setReduir] = useState(false);
  useEffect(() => {
    let viu = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((valor) => viu && setReduir(valor))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduir);
    return () => {
      viu = false;
      sub.remove();
    };
  }, []);
  return reduir;
}
