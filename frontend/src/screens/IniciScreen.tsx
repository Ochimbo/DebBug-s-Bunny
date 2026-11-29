import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { IndicatorId } from "../api/types";
import { Boto } from "../components/Boto";
import { AmbPlaca } from "../components/FonsPlaca";
import { IconaIndicador } from "../components/IconaIndicador";
import { LogoDebBug } from "../components/LogoDebBug";
import { Retrat } from "../components/Retrat";
import { MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, paleta, radius, spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { useDisseny } from "../disseny";

/** Quant es queda cada pantalla abans de passar sola a la següent. */
const DURADA_PORTADA = 2200;
const DURADA_CREDITS = 2400;

const PERFILS = ["veina", "jove", "comerciant", "gran", "mobilitatReduida"];
/** Què vol dir cada indicador, com al tauler «Indicadors que s'omplen» del prototip. */
const INDICADORS_EXEMPLE: { id: IndicatorId; valor: number }[] = [
  { id: "descans", valor: 70 },
  { id: "accessibilitat", valor: 40 },
  { id: "economia", valor: 55 },
  { id: "vidaSocial", valor: 80 },
  { id: "espaiCuidat", valor: 30 },
  { id: "seguretat", valor: 45 },
  { id: "convivencia", valor: 60 },
];

const INDICADORS_INTRO: { id: IndicatorId; nom: string; descripcio: string }[] = [
  { id: "descans", nom: "Descans", descripcio: "El descans nocturn del veïnat." },
  { id: "accessibilitat", nom: "Accessibilitat", descripcio: "Moure's pels espais públics sense obstacles." },
  { id: "economia", nom: "Economia", descripcio: "La vida dels comerços i del barri." },
  { id: "vidaSocial", nom: "Vida social", descripcio: "Trobar-se i compartir els espais comuns." },
  { id: "espaiCuidat", nom: "Espai cuidat", descripcio: "Espais nets, verds i ben cuidats." },
  {
    id: "seguretat",
    nom: "Seguretat percebuda",
    descripcio: "Sentir-se segur a qualsevol hora, també qui torna sola de nit.",
  },
  { id: "convivencia", nom: "Convivència", descripcio: "L'equilibri entre tothom." },
];

interface Pagina {
  titol: string;
  text: string;
  /** Es crida en pintar la pàgina, amb els estils del tema actiu. */
  visual: (estils: ReturnType<typeof useEstils>, esAmple: boolean, compacte: boolean) => ReactNode;
}

const PAGINES: Pagina[] = [
  {
    titol: "Benvinguda a La Plaça",
    text:
      "Una plaça de Lleida que comparteixen persones molt diferents: una veïna, un jove, una comerciant, " +
      "una persona gran i una persona amb mobilitat reduïda.",
    visual: (estils, esAmple) => (
      <View style={{ flexDirection: "row", gap: esAmple ? spacing.md : spacing.xs }}>
        {PERFILS.map((id) => (
          <Retrat key={id} perfilId={id} mida={esAmple ? 120 : 56} />
        ))}
      </View>
    ),
  },
  {
    titol: "Tu decideixes",
    text:
      "A cada torn arriba una situació de convivència: soroll, terrasses, neteja, mobilitat… Tria què fer entre " +
      "tres opcions. No hi ha respostes correctes: totes tenen conseqüències.",
    visual: (estils, esAmple) => (
      <View style={{ flexDirection: "row", gap: esAmple ? spacing.lg : spacing.md }}>
        {["A", "B", "C"].map((lletra) => (
          <View key={lletra} style={[estils.lletra, esAmple && estils.lletraAmple]}>
            <Text style={[estils.lletraText, esAmple && estils.lletraTextAmple]}>{lletra}</Text>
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
    visual: (_estils, esAmple) => (
      <View style={{ flexDirection: "row", gap: esAmple ? spacing.lg : spacing.sm }}>
        {INDICADORS_EXEMPLE.map((i) => (
          <IconaIndicador key={i.id} id={i.id} valor={i.valor} mida={esAmple ? 76 : 40} />
        ))}
      </View>
    ),
  },
  {
    titol: "Els indicadors",
    text: "Cada icona s'omple segons com van les coses. Si baixa de 25, es posa vermella: alerta!",
    visual: (estils, esAmple, compacte) => (
      <View style={estils.graella}>
        {INDICADORS_INTRO.map((i) => (
          <View key={i.id} style={[estils.cela, esAmple && estils.celaAmple, compacte && estils.celaIndicadorCompacte]}>
            <View
              style={[estils.targetaIndicador, compacte && estils.targetaIndicadorCompacte]}
              accessible
              accessibilityLabel={`${i.nom}: ${i.descripcio}`}
            >
              <IconaIndicador id={i.id} valor={100} mida={compacte ? 40 : esAmple ? 44 : 48} />
              <View style={estils.textIndicador}>
                <Text style={estils.indicadorNom}>{i.nom}</Text>
                <Text style={estils.indicadorDescripcio}>{i.descripcio}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    ),
  },
];

/** True si hi ha un lector de pantalla actiu: llavors les pantalles no passen soles. */
function useLectorPantalla(): boolean {
  const [actiu, setActiu] = useState(false);
  useEffect(() => {
    // A la web, React Native respon sempre que hi ha lector de pantalla (no ho pot saber): no en fem cas,
    // o la portada no passaria mai sola. Allà sempre es pot tocar o fer clic per avançar.
    if (Platform.OS === "web") return;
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
  const estils = useEstils();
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
  const estils = useEstils();
  return (
    <PantallaTocable durada={DURADA_PORTADA} onSeguent={onSeguent}>
      <View style={estils.centre}>
        <IconaIndicador id="convivencia" valor={100} mida={96} />
        <Text style={estils.portadaTitol} accessibilityRole="header">
          La Plaça
        </Text>
        <Text style={estils.portadaSubtitol}>Convivència en joc</Text>
      </View>
    </PantallaTocable>
  );
}

function Credits({ onSeguent }: { onSeguent: () => void }) {
  const estils = useEstils();
  const { esFosc } = useTema();
  return (
    <PantallaTocable durada={DURADA_CREDITS} onSeguent={onSeguent}>
      <View style={estils.centre}>
        <Text style={estils.developed}>Developed by</Text>
        <LogoDebBug mida={180} fons={esFosc ? paleta.ocre : paleta.tinta} descripcio="Logo de DebBug's Bunny: silueta d'un conill amb una pastanaga i un escarabat a sobre" />
        <Text style={estils.equip}>DebBug's Bunny</Text>
        <Text style={estils.esdeveniment}>HackEPS 2026 · Lleida</Text>
      </View>
    </PantallaTocable>
  );
}

/**
 * Intro en un carrusel horitzontal natiu: es passa de pàgina lliscant el dit o amb els botons, i cada pàgina
 * es pot desplaçar amunt i avall si no hi cap. El sistema distingeix sol el gest horitzontal del vertical.
 */
export function Intro({ onAcabar }: { onAcabar: () => void }) {
  const estils = useEstils();
  const { esAmple } = useDisseny();
  const { height: altFinestra } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [ample, setAmple] = useState(0);
  const [alt, setAlt] = useState(0);
  const carrusel = useRef<FlatList<Pagina>>(null);
  const esUltima = index === PAGINES.length - 1;
  const compacte = !esAmple && altFinestra < 700;

  const ves = (nou: number) => {
    if (nou < 0 || nou >= PAGINES.length) return;
    setIndex(nou);
    carrusel.current?.scrollToIndex({ index: nou, animated: true });
  };

  return (
    <View
      style={[
        estils.intro,
        esAmple && estils.introAmple,
        index === 3 && !esAmple && estils.introIndicadors,
        index === 3 && compacte && estils.introIndicadorsCompacte,
      ]}
    >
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

      <View
        style={estils.lliscable}
        onLayout={(e) => {
          setAmple(e.nativeEvent.layout.width);
          setAlt(e.nativeEvent.layout.height);
        }}
      >
        {ample > 0 && (
          <FlatList
            ref={carrusel}
            data={PAGINES}
            keyExtractor={(p) => p.titol}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: ample, offset: ample * i, index: i })}
            scrollEventThrottle={32}
            onScroll={(e) => {
              const actual = Math.round(e.nativeEvent.contentOffset.x / ample);
              if (actual !== index && actual >= 0 && actual < PAGINES.length) setIndex(actual);
            }}
            renderItem={({ item }) => (
              <View style={{ width: ample, height: alt }}>
                <ScrollView
                  // Cada pàgina ocupa tot el carrusel, i el contingut queda centrat verticalment.
                  style={{ flex: 1 }}
                  contentContainerStyle={[
                    estils.introCos,
                    index === 3 && !esAmple && estils.introCosIndicadors,
                    index === 3 && compacte && estils.introCosIndicadorsCompacte,
                  ]}
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled
                >
                  <View
                    style={[
                      estils.visual,
                      index === 3 && estils.visualIndicadors,
                      index === 3 && compacte && estils.visualIndicadorsCompacte,
                    ]}
                  >
                    {item.visual(estils, esAmple, index === 3 && compacte)}
                  </View>
                  <Text
                    style={[
                      estils.introTitol,
                      esAmple && estils.introTitolAmple,
                      index === 3 && compacte && estils.introTitolIndicadorsCompacte,
                    ]}
                    accessibilityRole="header"
                  >
                    {item.titol}
                  </Text>
                  <Text
                    style={[
                      estils.introText,
                      esAmple && estils.introTextAmple,
                      index === 3 && compacte && estils.introTextIndicadorsCompacte,
                    ]}
                  >
                    {item.text}
                  </Text>
                </ScrollView>
              </View>
            )}
          />
        )}
      </View>

      <View style={estils.punts} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {PAGINES.map((p, i) => (
          <View key={p.titol} style={[estils.punt, i === index && estils.puntActiu]} />
        ))}
      </View>
      <View style={estils.botons}>
        {index > 0 && (
          <View style={estils.botoEnrere}>
            <Boto label="Enrere" variant="secundari" onPress={() => ves(index - 1)} />
          </View>
        )}
        <View style={estils.botoEndavant}>
          <Boto label={esUltima ? "Comença" : "Següent"} onPress={() => (esUltima ? onAcabar() : ves(index + 1))} />
        </View>
      </View>
    </View>
  );
}

/** Inici de l'app: portada de La Plaça, «Developed by» amb el logo de l'equip i una intro que es pot ometre. */
export function IniciScreen({ onAcabar }: { onAcabar: () => void }) {
  const estils = useEstils();
  const [fase, setFase] = useState<"portada" | "credits" | "intro">("portada");
  return (
    <AmbPlaca>
      <SafeAreaView style={estils.pantalla} edges={["top", "left", "right", "bottom"]}>
        <Fosa clau={fase}>
          {fase === "portada" && <Portada onSeguent={() => setFase("credits")} />}
          {fase === "credits" && <Credits onSeguent={() => setFase("intro")} />}
          {fase === "intro" && <Intro onAcabar={onAcabar} />}
        </Fosa>
      </SafeAreaView>
    </AmbPlaca>
  );
}

const useEstils = creaEstils((colors) => ({
  pantalla: { flex: 1 },
  tocable: { flex: 1, justifyContent: "space-between" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.lg },
  portadaTitol: { ...tipus.portada, color: colors.text, marginTop: spacing.md },
  portadaSubtitol: { ...tipus.subtitol, color: colors.accent },
  developed: { ...tipus.cosGran, color: colors.textMuted, marginBottom: spacing.sm },
  equip: { ...tipus.display, color: colors.text, marginTop: spacing.md },
  esdeveniment: { ...tipus.cos, color: colors.textMuted },
  intro: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  introIndicadors: { gap: spacing.sm },
  introIndicadorsCompacte: { gap: spacing.xs },
  // A l'ordinador, la intro és més ampla i amb més aire.
  introAmple: { maxWidth: 920, padding: spacing.lg },
  introCap: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  introPas: { ...tipus.petit, color: colors.textMuted },
  ometre: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center", paddingHorizontal: spacing.sm },
  ometreText: { ...tipus.cosNegreta, color: colors.accent, textDecorationLine: "underline" },
  lliscable: { flex: 1, width: "100%" },
  botons: { flexDirection: "row", gap: spacing.sm },
  botoEnrere: { flex: 1 },
  botoEndavant: { flex: 2 },
  introCos: { flexGrow: 1, justifyContent: "center", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.sm },
  introCosIndicadors: { gap: spacing.sm, paddingHorizontal: 0 },
  introCosIndicadorsCompacte: { gap: spacing.xs },
  graella: {
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginHorizontal: -spacing.xs,
  },
  cela: { width: "100%", padding: spacing.xs },
  celaAmple: { width: "33.33%" },
  celaIndicadorCompacte: { paddingVertical: 0 },
  targetaIndicador: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  targetaIndicadorCompacte: { paddingVertical: 0, paddingHorizontal: spacing.xs },
  textIndicador: { flex: 1, gap: 2 },
  // El nom de cada indicador, un graó per sobre de la descripció (15 en lloc de 13).
  indicadorNom: { ...tipus.petitNegreta, color: colors.text },
  indicadorDescripcio: { ...tipus.minim, color: colors.textMuted },
  visual: { alignItems: "center", marginBottom: spacing.md },
  visualIndicadors: { marginBottom: spacing.xs },
  visualIndicadorsCompacte: { marginBottom: 0 },
  introTitol: { ...tipus.titol1, color: colors.text, textAlign: "center" },
  introTitolIndicadorsCompacte: { ...tipus.titol2 },
  introText: { ...tipus.cosGran, color: colors.text, textAlign: "center" },
  introTextIndicadorsCompacte: { ...tipus.petit },
  // A l'ordinador, el títol i el text de cada pàgina, més grans.
  introTitolAmple: { ...tipus.display },
  introTextAmple: { ...tipus.cosMoltGran, maxWidth: 720 },
  punts: { flexDirection: "row", justifyContent: "center", gap: spacing.sm },
  punt: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border },
  puntActiu: { backgroundColor: colors.ink, width: 24 },
  lletra: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: paleta.tinta,
    alignItems: "center",
    justifyContent: "center",
  },
  lletraText: { ...tipus.titol1, color: paleta.ocre },
  lletraAmple: { width: 104, height: 104, borderRadius: radius.lg },
  lletraTextAmple: { ...tipus.portada },
}));
