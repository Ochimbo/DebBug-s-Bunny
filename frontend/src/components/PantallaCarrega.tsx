import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Profile } from "../api/types";
import { spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { useDisseny } from "../disseny";
import { estatAnim, SATISFACCIO_INICIAL } from "../game/format";
import { AmbPlaca } from "./FonsPlaca";
import { IconaIndicador } from "./IconaIndicador";
import { Retrat } from "./Retrat";

/** Cada quant canvia la frase de sota el títol. */
const CADA_FRASE = 2600;
/** Temps entre l'aparició d'un personatge i el següent. */
const CADA_PERSONATGE = 450;

/** True si el sistema demana reduir el moviment. */
function useSenseMoviment(): boolean {
  const [reduir, setReduir] = useState(false);
  useEffect(() => {
    let viu = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => viu && setReduir(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduir);
    return () => {
      viu = false;
      sub.remove();
    };
  }, []);
  return reduir;
}

/** El rosetó de la Seu Vella girant a poc a poc. */
function Roseto({ senseMoviment }: { senseMoviment: boolean }) {
  const gir = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (senseMoviment) return;
    const animacio = Animated.loop(
      Animated.timing(gir, { toValue: 1, duration: 6000, easing: Easing.linear, useNativeDriver: true }),
    );
    animacio.start();
    return () => animacio.stop();
  }, [gir, senseMoviment]);
  const rotate = gir.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <IconaIndicador id="convivencia" valor={100} mida={88} />
    </Animated.View>
  );
}

/** Un personatge que entra des de baix i es queda respirant suaument. */
function Personatge({
  perfil,
  ordre,
  senseMoviment,
  mida,
  satisfaccio,
}: {
  perfil: Profile;
  ordre: number;
  senseMoviment: boolean;
  mida: number;
  satisfaccio?: number;
}) {
  const entrada = useRef(new Animated.Value(senseMoviment ? 1 : 0)).current;
  const respira = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (senseMoviment) {
      entrada.setValue(1);
      return;
    }
    const animacio = Animated.sequence([
      Animated.timing(entrada, {
        toValue: 1,
        duration: 600,
        delay: ordre * CADA_PERSONATGE,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(respira, { toValue: 1, duration: 1400 + ordre * 120, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(respira, { toValue: 0, duration: 1400 + ordre * 120, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
    ]);
    animacio.start();
    return () => animacio.stop();
  }, [entrada, respira, ordre, senseMoviment]);

  const translateY = Animated.add(
    entrada.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }),
    respira.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }),
  );
  return (
    <Animated.View style={{ opacity: entrada, transform: [{ translateY }] }}>
      <Retrat
        perfilId={perfil.id}
        avatar={perfil.personalitzat?.seleccio.avatar}
        emoji={perfil.emoji}
        mida={mida}
        estat={estatAnim(satisfaccio ?? SATISFACCIO_INICIAL)}
      />
    </Animated.View>
  );
}

interface Props {
  titol: string;
  /** Frases que van canviant sota el títol. */
  frases: string[];
  /** Si hi són, els personatges van apareixent un darrere l'altre a la part de baix. */
  personatges?: Profile[];
  /** Satisfacció actual de cada perfil: es veu a la cara dels personatges. */
  satisfaccio?: Record<string, number>;
}

/** Pantalla d'espera amb el rosetó girant, frases que canvien i, opcionalment, els personatges entrant. */
export function PantallaCarrega({ titol, frases, personatges, satisfaccio }: Props) {
  const estils = useEstils();
  const senseMoviment = useSenseMoviment();
  const { esAmple, amplada } = useDisseny();
  // Al mòbil, retrats petits; a l'ordinador, grans i repartits per tot l'ample (fins a 220 cadascun).
  const midaRetrat =
    esAmple && personatges?.length
      ? Math.min(220, Math.floor((amplada - spacing.lg * 2 - spacing.lg * (personatges.length - 1)) / personatges.length))
      : 60;
  const [index, setIndex] = useState(0);
  const opacitat = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (frases.length < 2) return;
    const t = setInterval(() => {
      Animated.timing(opacitat, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setIndex((i) => (i + 1) % frases.length);
        Animated.timing(opacitat, { toValue: 1, duration: 350, useNativeDriver: true }).start();
      });
    }, CADA_FRASE);
    return () => clearInterval(t);
  }, [frases.length, opacitat]);

  return (
    <AmbPlaca satisfaccio={satisfaccio}>
      <SafeAreaView style={estils.pantalla} edges={["top", "left", "right", "bottom"]}>
        <View
          style={estils.centre}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={titol}
          accessibilityLiveRegion="polite"
        >
          <Roseto senseMoviment={senseMoviment} />
          <Text style={estils.titol}>{titol}</Text>
          <Animated.Text style={[estils.frase, { opacity: opacitat }]}>{frases[index]}</Animated.Text>
        </View>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {personatges && (
            <View style={[estils.personatges, esAmple && estils.personatgesAmple]}>
              {personatges.map((perfil, i) => (
                <Personatge
                  key={perfil.id}
                  perfil={perfil}
                  ordre={i}
                  senseMoviment={senseMoviment}
                  mida={midaRetrat}
                  satisfaccio={satisfaccio?.[perfil.id]}
                />
              ))}
            </View>
          )}
        </View>
      </SafeAreaView>
    </AmbPlaca>
  );
}

const useEstils = creaEstils((colors) => ({
  pantalla: { flex: 1, justifyContent: "space-between" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.lg },
  titol: { ...tipus.titol1, color: colors.text, textAlign: "center", marginTop: spacing.sm },
  frase: { ...tipus.cosCursiva, color: colors.textMuted, textAlign: "center", minHeight: 52 },
  personatges: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.sm, marginBottom: -spacing.sm },
  personatgesAmple: { gap: spacing.lg, paddingHorizontal: spacing.lg },
}));
