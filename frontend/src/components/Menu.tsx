import { createContext, type ReactNode, useContext, useState } from "react";
import { FlatList, Modal, Pressable, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Rect } from "react-native-svg";
import type { Profile } from "../api/types";
import { Intro } from "../screens/IniciScreen";
import { MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, paleta, radius, spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { useDisseny } from "../disseny";
import { Boto } from "./Boto";
import { AmbPlaca } from "./FonsPlaca";
import { LogoDebBug } from "./LogoDebBug";
import { ProfileCard } from "./ProfileCard";

type Vista = "tancat" | "menu" | "confirmar" | "personatges" | "intro" | "sobre";

const MenuContext = createContext<{ obre: () => void } | null>(null);

interface Props {
  perfils: Profile[];
  /** Satisfacció actual de cada perfil, per a la cara dels retrats. */
  satisfaccio?: Record<string, number>;
  onReiniciar: () => void;
  children: ReactNode;
}

/** Dona el menú a les pantalles del joc: `BotoMenu` l'obre des de qualsevol capçalera. */
export function ProveidorMenu({ perfils, satisfaccio = {}, onReiniciar, children }: Props) {
  const [vista, setVista] = useState<Vista>("tancat");
  const { esAmple } = useDisseny();
  const tanca = () => setVista("tancat");
  return (
    <MenuContext.Provider value={{ obre: () => setVista("menu") }}>
      {children}
      <Modal
        visible={vista === "menu" || vista === "confirmar"}
        transparent
        // Al mòbil puja des de baix; a l'ordinador és un panell lateral que apareix amb una fosa.
        animationType={esAmple ? "fade" : "slide"}
        onRequestClose={tanca}
      >
        {vista === "confirmar" ? (
          <Confirmar
            onCancela={() => setVista("menu")}
            onConfirma={() => {
              tanca();
              onReiniciar();
            }}
          />
        ) : (
          <Panell onTria={setVista} onTanca={tanca} />
        )}
      </Modal>
      <Modal visible={vista === "personatges"} animationType="slide" onRequestClose={tanca}>
        <PantallaMenu titol="Els personatges" onTanca={tanca}>
          <Personatges perfils={perfils} satisfaccio={satisfaccio} />
        </PantallaMenu>
      </Modal>
      <Modal visible={vista === "intro"} animationType="slide" onRequestClose={tanca}>
        <PantallaMenu titol="Com es juga" onTanca={tanca} ambPlaca>
          <Intro onAcabar={tanca} />
        </PantallaMenu>
      </Modal>
      <Modal visible={vista === "sobre"} animationType="slide" onRequestClose={tanca}>
        <PantallaMenu titol="Sobre nosaltres" onTanca={tanca}>
          <SobreNosaltres />
        </PantallaMenu>
      </Modal>
    </MenuContext.Provider>
  );
}

/** Botó de menú per a les capçaleres. Si no hi ha menú (fora del joc), no es mostra. */
export function BotoMenu() {
  const menu = useContext(MenuContext);
  const { colors } = useTema();
  if (!menu) return null;
  return (
    <Pressable
      onPress={menu.obre}
      accessibilityRole="button"
      accessibilityLabel="Obre el menú"
      hitSlop={8}
      style={({ pressed }) => ({
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        borderRadius: MIN_TOUCH_TARGET / 2,
        borderWidth: 2,
        borderColor: colors.ink,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Rect x={3} y={5} width={18} height={2.6} rx={1.3} fill={colors.ink} />
        <Rect x={3} y={10.7} width={18} height={2.6} rx={1.3} fill={colors.ink} />
        <Rect x={3} y={16.4} width={18} height={2.6} rx={1.3} fill={colors.ink} />
      </Svg>
    </Pressable>
  );
}

function Opcio({ text, detall, onPress }: { text: string; detall: string; onPress: () => void }) {
  const estils = useEstils();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={detall}
      style={({ pressed }) => [estils.opcio, pressed && estils.premut]}
    >
      <View style={estils.opcioCos}>
        <Text style={estils.opcioText}>{text}</Text>
        <Text style={estils.opcioDetall}>{detall}</Text>
      </View>
      <Text style={estils.fletxa} accessibilityElementsHidden importantForAccessibility="no">
        ›
      </Text>
    </Pressable>
  );
}

/** El panell que puja des de baix amb les opcions del menú. */
function Panell({ onTria, onTanca }: { onTria: (vista: Vista) => void; onTanca: () => void }) {
  const estils = useEstils();
  const { colors, esFosc, setPreferencia } = useTema();
  const { esAmple } = useDisseny();
  return (
    <View style={[estils.fonsModal, esAmple && estils.fonsLateral]}>
      <Pressable style={estils.tapa} onPress={onTanca} accessibilityRole="button" accessibilityLabel="Tanca el menú" />
      <SafeAreaView edges={esAmple ? ["top", "bottom"] : ["bottom"]} style={[estils.panell, esAmple && estils.panellLateral]}>
        {!esAmple && (
          <View style={estils.agafador} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
        )}
        <Text style={estils.titolPanell} accessibilityRole="header">
          Menú
        </Text>
        <Opcio text="Torna a començar" detall="Comença una partida nova des dels personatges" onPress={() => onTria("confirmar")} />
        <Opcio text="Els personatges" detall="Torna a veure qui comparteix la plaça" onPress={() => onTria("personatges")} />
        <Opcio text="Com es juga" detall="Torna a veure la intro" onPress={() => onTria("intro")} />
        <View style={estils.opcio}>
          <View style={estils.opcioCos}>
            <Text style={estils.opcioText}>Mode fosc</Text>
            <Text style={estils.opcioDetall}>{esFosc ? "Activat" : "Desactivat"}</Text>
          </View>
          <Switch
            value={esFosc}
            onValueChange={(fosc) => setPreferencia(fosc ? "fosc" : "clar")}
            accessibilityLabel="Mode fosc"
            trackColor={{ false: colors.border, true: paleta.ocre }}
            thumbColor={colors.card}
          />
        </View>
        <Opcio text="Sobre nosaltres" detall="L'equip DebBug's Bunny i la HackEPS" onPress={() => onTria("sobre")} />
        <Boto label="Tanca" variant="secundari" onPress={onTanca} />
      </SafeAreaView>
    </View>
  );
}

function Confirmar({ onCancela, onConfirma }: { onCancela: () => void; onConfirma: () => void }) {
  const estils = useEstils();
  const { esAmple } = useDisseny();
  return (
    <View style={[estils.fonsModal, esAmple && estils.fonsLateral]}>
      <Pressable style={estils.tapa} onPress={onCancela} accessibilityRole="button" accessibilityLabel="Cancel·la" />
      <SafeAreaView edges={esAmple ? ["top", "bottom"] : ["bottom"]} style={[estils.panell, esAmple && estils.panellLateral]}>
        <Text style={estils.titolPanell} accessibilityRole="header">
          Vols tornar a començar?
        </Text>
        <Text style={estils.text}>Es perdran les decisions d'aquesta partida.</Text>
        <Boto label="Sí, torna a començar" onPress={onConfirma} />
        <Boto label="Cancel·la" variant="secundari" onPress={onCancela} />
      </SafeAreaView>
    </View>
  );
}

/** Pantalla completa dins del menú, amb el títol i un botó per tancar-la. */
/** Pantalla d'una opció del menú. `ambPlaca`: amb la plaça animada al fons (el tutorial). */
function PantallaMenu({
  titol,
  onTanca,
  ambPlaca = false,
  children,
}: {
  titol: string;
  onTanca: () => void;
  ambPlaca?: boolean;
  children: ReactNode;
}) {
  const estils = useEstils();
  const pantalla = (
    <SafeAreaView style={ambPlaca ? estils.pantallaPlaca : estils.pantalla} edges={["top", "left", "right", "bottom"]}>
      <View style={estils.capcalera}>
        <Text style={estils.titolPantalla} accessibilityRole="header">
          {titol}
        </Text>
        <Pressable
          onPress={onTanca}
          accessibilityRole="button"
          accessibilityLabel={`Tanca «${titol}»`}
          style={({ pressed }) => [estils.tanca, pressed && estils.premut]}
        >
          <Text style={estils.tancaText}>Tanca</Text>
        </Pressable>
      </View>
      <View style={estils.cos}>{children}</View>
    </SafeAreaView>
  );
  return ambPlaca ? <AmbPlaca>{pantalla}</AmbPlaca> : pantalla;
}

function Personatges({ perfils, satisfaccio }: { perfils: Profile[]; satisfaccio: Record<string, number> }) {
  const estils = useEstils();
  return (
    <FlatList
      data={perfils}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <ProfileCard profile={item} satisfaccio={satisfaccio[item.id]} />}
      ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      contentContainerStyle={estils.llista}
    />
  );
}

function SobreNosaltres() {
  const estils = useEstils();
  const { esFosc } = useTema();
  return (
    <View style={estils.sobre}>
      <LogoDebBug
        mida={160}
        fons={esFosc ? paleta.ocre : paleta.tinta}
        descripcio="Logo de DebBug's Bunny: silueta d'un conill amb una pastanaga i un escarabat a sobre"
      />
      <Text style={estils.equip}>DebBug's Bunny</Text>
      <Text style={estils.text}>Ferran, Eloi, Eudald i Kiara</Text>
      <Text style={estils.textSuau}>HackEPS 2026 · Lleida</Text>
      <Text style={estils.textSuau}>Repte de La Paeria: «Convivència en joc»</Text>
    </View>
  );
}

const useEstils = creaEstils((colors) => ({
  fonsModal: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.velo },
  tapa: { flex: 1 },
  panell: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: "center",
  },
  // A l'ordinador: panell a la dreta, de dalt a baix.
  fonsLateral: { flexDirection: "row", justifyContent: "flex-end", alignItems: "stretch" },
  panellLateral: {
    width: 400,
    maxWidth: "100%",
    alignSelf: "stretch",
    borderTopRightRadius: 0,
    borderTopLeftRadius: radius.lg,
    borderBottomLeftRadius: radius.lg,
    paddingTop: spacing.lg,
  },
  agafador: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border },
  titolPanell: { ...tipus.titol2, color: colors.text, marginBottom: spacing.xs },
  opcio: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  premut: { opacity: 0.7 },
  opcioCos: { flex: 1, gap: 2 },
  opcioText: { ...tipus.cosNegreta, color: colors.text },
  opcioDetall: { ...tipus.petit, color: colors.textMuted },
  fletxa: { ...tipus.titol2, color: colors.textMuted },
  text: { ...tipus.cos, color: colors.text, textAlign: "center" },
  textSuau: { ...tipus.petit, color: colors.textMuted, textAlign: "center" },
  pantalla: { flex: 1, backgroundColor: colors.background },
  pantallaPlaca: { flex: 1 },
  capcalera: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  titolPantalla: { ...tipus.titol2, color: colors.text, flexShrink: 1 },
  tanca: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center", paddingHorizontal: spacing.sm },
  tancaText: { ...tipus.cosNegreta, color: colors.accent, textDecorationLine: "underline" },
  cos: { flex: 1 },
  llista: { padding: spacing.md, maxWidth: MAX_CONTENT_WIDTH, width: "100%", alignSelf: "center" },
  sobre: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.lg },
  equip: { ...tipus.display, color: colors.text, marginTop: spacing.md, textAlign: "center" },
}));
