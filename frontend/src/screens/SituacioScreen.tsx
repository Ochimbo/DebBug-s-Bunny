import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { GameContent, Indicator, IndicatorValues, InvalidacioApi, Introduccio, Scenario, SeguentApi } from "../api/types";
import { BarraIndicadors } from "../components/BarraIndicadors";
import { Boto } from "../components/Boto";
import { Horitzo } from "../components/Horitzo";
import { ModalInvalidacio } from "../components/ModalInvalidacio";
import { PantallaCarrega } from "../components/PantallaCarrega";
import { PropostaLliure } from "../components/PropostaLliure";
import type { Decisio } from "../game/useJoc";
import { colors, fonts, MAX_CONTENT_WIDTH, paleta, radius, spacing } from "../theme";

/** Com està la plaça abans de decidir (el darrer resultat, o els valors inicials). */
export interface EstatPlaca {
  indicadors: IndicatorValues;
  convivencia: number;
}

interface Props {
  situacio: Scenario;
  seguent: SeguentApi;
  indicadors: Indicator[];
  estat: EstatPlaca;
  /** Introducció de la IA si la situació arriba per una decisió antiga (si no, es mostra la frase de reserva). */
  introduccio: Introduccio | null;
  enviant: boolean;
  error?: string;
  onDecidir: (decisio: Decisio) => void;
  /** Si el backend pot analitzar propostes lliures. */
  propostes?: GameContent["propostes"];
  /** Proposta lliure bloquejada en aquesta situació. */
  propostaBloquejada?: boolean;
  /** Pop-up quan la proposta lliure no compta. */
  invalidacio?: InvalidacioApi;
  onTancaInvalidacio?: () => void;
}

const LLETRES = ["A", "B", "C", "D", "E"];

/** Mentre la IA i el motor calculen la decisió. */
const FRASES_DECISIO = [
  "Els veïns en parlen al banc de la plaça.",
  "La Carme ho comenta darrere la barra.",
  "La Rosa s'ho mira des del balcó.",
  "L'Arnau ho explica al grup.",
  "En Jordi comprova si encara hi pot passar.",
  "La Núria hi pensa abans d'anar a dormir.",
];

/** Una situació de la plaça: la persona que juga tria una de les opcions de la biblioteca. */
export function SituacioScreen({
  situacio,
  seguent,
  indicadors,
  estat,
  introduccio,
  enviant,
  error,
  onDecidir,
  propostes,
  propostaBloquejada = false,
  invalidacio,
  onTancaInvalidacio = () => {},
}: Props) {
  const [opcioId, setOpcioId] = useState<string | undefined>();
  const opcio = situacio.opcions.find((o) => o.id === opcioId);
  const { diferit } = seguent;
  const textDiferit = introduccio?.situacioId === situacio.id ? introduccio.text : diferit?.per;

  if (enviant) return <PantallaCarrega titol="La plaça està decidint…" frases={FRASES_DECISIO} />;

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.contingut}>
          <View style={styles.capcalera}>
            <Text style={styles.marca}>La Plaça</Text>
            <Text style={styles.progres}>
              Torn {seguent.torn} de {seguent.torns}
            </Text>
          </View>

          <BarraIndicadors indicadors={indicadors} valors={estat.indicadors} convivencia={estat.convivencia} />

          <View style={styles.carta}>
            <Text style={styles.categoria}>{situacio.categoria}</Text>
            <Text style={styles.titol} accessibilityRole="header">
              {situacio.titol}
            </Text>
            {diferit && (
              <View style={styles.diferit}>
                <Text style={styles.diferitTitol}>
                  Per la teva decisió a «{diferit.origen.titol}»: {diferit.origen.opcio}
                </Text>
                <Text style={styles.diferitText} accessibilityLiveRegion="polite">
                  {textDiferit}
                </Text>
              </View>
            )}
            <Text style={styles.contextText}>{situacio.context}</Text>
          </View>

          <Text style={styles.pregunta}>Què hi fas?</Text>

          <View style={styles.opcions} accessibilityRole="radiogroup">
            {situacio.opcions.map((o, i) => {
              const triada = o.id === opcioId;
              return (
                <Pressable
                  key={o.id}
                  onPress={() => setOpcioId(o.id)}
                  disabled={enviant}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: triada, disabled: enviant }}
                  accessibilityLabel={`Opció ${LLETRES[i] ?? i + 1}: ${o.text}`}
                  style={({ pressed }) => [styles.opcio, triada && styles.opcioTriada, pressed && styles.premut]}
                >
                  <View style={[styles.lletra, triada && styles.lletraTriada]}>
                    <Text style={[styles.lletraText, triada && styles.lletraTextTriada]}>{LLETRES[i] ?? i + 1}</Text>
                  </View>
                  <Text style={[styles.opcioText, triada && styles.opcioTextTriada]}>{o.text}</Text>
                </Pressable>
              );
            })}
          </View>

          <PropostaLliure
            disponible={propostes?.disponible ?? false}
            motiuNoDisponible={propostes?.motiu}
            bloquejada={propostaBloquejada}
            enviant={enviant}
            onProposar={(freeText) => onDecidir({ freeText })}
          />

          {error && (
            <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}

          <Boto
            label="Decideix"
            onPress={() => opcio && onDecidir({ opcioId: opcio.id, resposta: opcio.text })}
            disabled={!opcio}
            accessibilityHint="Envia la teva decisió i mostra com hi reacciona la plaça"
          />
        </View>
        <Horitzo />
      </ScrollView>
      <ModalInvalidacio invalidacio={invalidacio} onTanca={onTancaInvalidacio} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: "space-between" },
  contingut: {
    padding: spacing.md,
    gap: spacing.md,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  capcalera: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  marca: { fontFamily: fonts.titol, fontSize: 26, color: colors.text },
  progres: { fontFamily: fonts.text, fontSize: 15, color: colors.textMuted },
  carta: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
    gap: spacing.sm,
  },
  categoria: { fontFamily: fonts.titolMitja, fontSize: 14, letterSpacing: 0.6, color: colors.accent },
  titol: { fontFamily: fonts.titol, fontSize: 28, lineHeight: 31, color: colors.text },
  diferit: {
    backgroundColor: colors.track,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  diferitTitol: { fontFamily: fonts.textNegreta, fontSize: 14, color: colors.accent },
  diferitText: { fontFamily: fonts.textCursiva, fontSize: 17, lineHeight: 23, color: colors.text },
  contextText: { fontFamily: fonts.text, fontSize: 18, lineHeight: 25, color: colors.text },
  pregunta: { fontFamily: fonts.titol, fontSize: 20, color: colors.text },
  opcions: { gap: spacing.sm },
  opcio: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  opcioTriada: { backgroundColor: paleta.ocre },
  premut: { opacity: 0.85 },
  lletra: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: paleta.ocre,
    alignItems: "center",
    justifyContent: "center",
  },
  lletraTriada: { backgroundColor: colors.ink },
  lletraText: { fontFamily: fonts.titol, fontSize: 17, color: colors.ink },
  lletraTextTriada: { color: paleta.pedraClara },
  opcioText: { flex: 1, fontFamily: fonts.text, fontSize: 17, lineHeight: 23, color: paleta.pedraClara },
  opcioTextTriada: { fontFamily: fonts.textNegreta, color: colors.ink },
  error: { fontFamily: fonts.text, fontSize: 16, lineHeight: 22, color: colors.error },
});
