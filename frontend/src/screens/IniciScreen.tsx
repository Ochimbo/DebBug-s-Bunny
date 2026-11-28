import { type ReactNode, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { IndicatorId } from "../api/types";
import { Boto } from "../components/Boto";
import { Horitzo } from "../components/Horitzo";
import { IconaIndicador } from "../components/IconaIndicador";
import { LogoDebBug } from "../components/LogoDebBug";
import { Retrat } from "../components/Retrat";
import { colors, fonts, MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, paleta, radius, spacing } from "../theme";

/** Quant es queda cada pantalla abans de passar sola a la següent. */
const DURADA_PORTADA = 2200;
const DURADA_CREDITS = 2400;

const PERFILS = ["veina", "jove", "comerciant", "gran", "mobilitatReduida"];
const INDICADORS_EXEMPLE: { id: IndicatorId; valor: number }[] = [
  { id: "descans", valor: 70 },
  { id: "accessibilitat", valor: 40 },
  { id: "economia", valor: 55 },
  { id: "vidaSocial", valor: 80 },
  { id: "espaiCuidat", valor: 30 },
  { id: "convivencia", valor: 60 },
];

interface Pagina {
  titol: string;
  text: string;
  /** Es crida en pintar la pàgina (els estils es defineixen al final del fitxer). */
  visual: () => ReactNode;
}

const PAGINES: Pagina[] = [
  {
    titol: "Benvinguda a La Plaça",
    text:
      "Una plaça de Lleida que comparteixen persones molt diferents: una veïna, un jove, una comerciant, " +
      "una persona gran i una persona amb mobilitat reduïda.",
    visual: () => (
      <View style={{ flexDirection: "row", gap: spacing.xs }}>
        {PERFILS.map((id) => (
          <Retrat key={id} perfilId={id} mida={56} />
        ))}
      </View>
    ),
  },
  {
    titol: "Tu decideixes",
    text:
      "A cada torn arriba una situació de convivència: soroll, terrasses, neteja, mobilitat… Tria què fer entre " +
      "tres opcions. No hi ha respostes correctes: totes tenen conseqüències.",
    visual: () => (
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        {["A", "B", "C"].map((lletra) => (
          <View key={lletra} style={estils.lletra}>
            <Text style={estils.lletraText}>{lletra}</Text>
          </View>
        ))}
      </View>
    ),
  },
  {
    titol: "Mira què passa",
    text:
      "Els indicadors de la plaça pugen o baixen i cada persona et diu què en pensa. Al final, un mediador repassa " +
      "el teu camí i què hauria passat amb altres decisions.",
    visual: () => (
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        {INDICADORS_EXEMPLE.map((i) => (
          <IconaIndicador key={i.id} id={i.id} valor={i.valor} mida={40} />
        ))}
      </View>
    ),
  },
];

/** True si hi ha un lector de pantalla actiu: llavors les pantalles no passen soles. */
function useLectorPantalla(): boolean {
  const [actiu, setActiu] = useState(false);
  useEffect(() => {
    let viu = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((valor) => viu && setActiu(valor))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setActiu);
    return () => {
      viu = false;
      sub.remove();
    };
  }, []);
  return actiu;
}

/** Fosa d'entrada cada cop que canvia el contingut. */
function Fosa({ clau, children }: { clau: string; children: ReactNode }) {
  const opacitat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    opacitat.setValue(0);
    const animacio = Animated.timing(opacitat, { toValue: 1, duration: 450, useNativeDriver: true });
    animacio.start();
    return () => animacio.stop();
  }, [clau, opacitat]);
  return <Animated.View style={{ flex: 1, opacity: opacitat }}>{children}</Animated.View>;
}

/** Pantalla que es pot tocar sencera per continuar (i que passa sola si no hi ha lector de pantalla). */
function PantallaTocable({ durada, onSeguent, children }: { durada: number; onSeguent: () => void; children: ReactNode }) {
  const lector = useLectorPantalla();
  useEffect(() => {
    if (lector) return;
    const t = setTimeout(onSeguent, durada);
    return () => clearTimeout(t);
  }, [lector, durada, onSeguent]);
  return (
    <Pressable
      style={estils.tocable}
      onPress={onSeguent}
      accessibilityRole="button"
      accessibilityHint="Toca per continuar"
    >
      {children}
    </Pressable>
  );
}

function Portada({ onSeguent }: { onSeguent: () => void }) {
  return (
    <PantallaTocable durada={DURADA_PORTADA} onSeguent={onSeguent}>
      <View style={estils.centre}>
        <IconaIndicador id="convivencia" valor={100} mida={96} />
        <Text style={estils.portadaTitol} accessibilityRole="header">
          La Plaça
        </Text>
        <Text style={estils.portadaSubtitol}>Convivència en joc</Text>
      </View>
      <Horitzo alcada={110} />
    </PantallaTocable>
  );
}

function Credits({ onSeguent }: { onSeguent: () => void }) {
  return (
    <PantallaTocable durada={DURADA_CREDITS} onSeguent={onSeguent}>
      <View style={estils.centre}>
        <Text style={estils.developed}>Developed by</Text>
        <LogoDebBug mida={180} descripcio="Logo de DebBug's Bunny: silueta d'un conill amb una pastanaga i un escarabat a sobre" />
        <Text style={estils.equip}>DebBug's Bunny</Text>
        <Text style={estils.esdeveniment}>HackEPS 2026 · Lleida</Text>
      </View>
    </PantallaTocable>
  );
}

/** Distància mínima (en punts) que s'ha d'arrossegar el dit per canviar de pàgina. */
const LLINDAR_LLISCAR = 50;

function Intro({ onAcabar }: { onAcabar: () => void }) {
  const [index, setIndex] = useState(0);
  const pagina = PAGINES[index]!;
  const esUltima = index === PAGINES.length - 1;

  // El PanResponder es crea un cop: llegeix la pàgina actual d'aquesta ref.
  const indexRef = useRef(index);
  indexRef.current = index;
  const desplacament = useRef(new Animated.Value(0)).current;

  const anar = (direccio: 1 | -1) => {
    const nou = indexRef.current + direccio;
    if (nou >= 0 && nou < PAGINES.length) setIndex(nou);
  };

  /** Lliscar el dit cap a l'esquerra va endavant; cap a la dreta, enrere. El text segueix el dit. */
  const lliscar = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_e, g) => desplacament.setValue(g.dx * 0.6),
      onPanResponderRelease: (_e, g) => {
        if (g.dx < -LLINDAR_LLISCAR) anar(1);
        else if (g.dx > LLINDAR_LLISCAR) anar(-1);
        Animated.spring(desplacament, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(desplacament, { toValue: 0, useNativeDriver: true }).start();
      },
    }),
  ).current;

  return (
    <View style={estils.intro}>
      <View style={estils.introCap}>
        <Text style={estils.introPas}>
          {index + 1} de {PAGINES.length}
        </Text>
        <Pressable
          onPress={onAcabar}
          accessibilityRole="button"
          accessibilityLabel="Omet la intro"
          style={({ pressed }) => [estils.ometre, pressed && { opacity: 0.7 }]}
        >
          <Text style={estils.ometreText}>Omet la intro</Text>
        </Pressable>
      </View>

      <Animated.View
        style={[estils.lliscable, { transform: [{ translateX: desplacament }] }]}
        {...lliscar.panHandlers}
        // Amb lector de pantalla: lliscar amunt o avall canvia de pàgina.
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${pagina.titol}. ${pagina.text}`}
        accessibilityValue={{ text: `Pàgina ${index + 1} de ${PAGINES.length}` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => anar(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      >
        <Fosa clau={String(index)}>
          <View style={estils.introCos}>
            <View style={estils.visual}>{pagina.visual()}</View>
            <Text style={estils.introTitol} accessibilityRole="header">
              {pagina.titol}
            </Text>
            <Text style={estils.introText}>{pagina.text}</Text>
          </View>
        </Fosa>
      </Animated.View>

      <View style={estils.punts} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {PAGINES.map((p, i) => (
          <View key={p.titol} style={[estils.punt, i === index && estils.puntActiu]} />
        ))}
      </View>
      <Boto
        label={esUltima ? "Comença" : "Següent"}
        onPress={() => (esUltima ? onAcabar() : setIndex((i) => i + 1))}
      />
    </View>
  );
}

/** Inici de l'app: portada de La Plaça, «Developed by» amb el logo de l'equip i una intro que es pot ometre. */
export function IniciScreen({ onAcabar }: { onAcabar: () => void }) {
  const [fase, setFase] = useState<"portada" | "credits" | "intro">("portada");
  return (
    <SafeAreaView style={estils.pantalla} edges={["top", "left", "right", "bottom"]}>
      <Fosa clau={fase}>
        {fase === "portada" && <Portada onSeguent={() => setFase("credits")} />}
        {fase === "credits" && <Credits onSeguent={() => setFase("intro")} />}
        {fase === "intro" && <Intro onAcabar={onAcabar} />}
      </Fosa>
    </SafeAreaView>
  );
}

const estils = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.background },
  tocable: { flex: 1, justifyContent: "space-between" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.lg },
  portadaTitol: { fontFamily: fonts.titol, fontSize: 64, lineHeight: 70, color: colors.text, marginTop: spacing.md },
  portadaSubtitol: { fontFamily: fonts.titolMitja, fontSize: 22, color: colors.accent },
  developed: { fontFamily: fonts.text, fontSize: 18, color: colors.textMuted, marginBottom: spacing.sm },
  equip: { fontFamily: fonts.titol, fontSize: 36, color: colors.text, marginTop: spacing.md },
  esdeveniment: { fontFamily: fonts.text, fontSize: 17, color: colors.textMuted },
  intro: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  introCap: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  introPas: { fontFamily: fonts.text, fontSize: 15, color: colors.textMuted },
  ometre: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center", paddingHorizontal: spacing.sm },
  ometreText: { fontFamily: fonts.textNegreta, fontSize: 16, color: colors.accent, textDecorationLine: "underline" },
  lliscable: { flex: 1, width: "100%" },
  introCos: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.sm },
  visual: { alignItems: "center", marginBottom: spacing.md },
  introTitol: { fontFamily: fonts.titol, fontSize: 32, lineHeight: 36, color: colors.text, textAlign: "center" },
  introText: { fontFamily: fonts.text, fontSize: 19, lineHeight: 27, color: colors.text, textAlign: "center" },
  punts: { flexDirection: "row", justifyContent: "center", gap: spacing.sm },
  punt: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border },
  puntActiu: { backgroundColor: colors.ink, width: 24 },
  lletra: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  lletraText: { fontFamily: fonts.titol, fontSize: 28, color: paleta.ocre },
});
