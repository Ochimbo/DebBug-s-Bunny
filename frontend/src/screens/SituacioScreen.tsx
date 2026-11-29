import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { GameContent, Indicator, IndicatorValues, InvalidacioApi, Introduccio, Scenario, SeguentApi } from "../api/types";
import { BarraIndicadors } from "../components/BarraIndicadors";
import { Boto } from "../components/Boto";
import { BotoMenu } from "../components/Menu";
import { Horitzo } from "../components/Horitzo";
import { ModalInvalidacio } from "../components/ModalInvalidacio";
import { PantallaCarrega } from "../components/PantallaCarrega";
import { PropostaLliure } from "../components/PropostaLliure";
import type { Decisio } from "../game/useJoc";
import { MAX_CONTENT_WIDTH, paleta, radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { MAX_AMPLADA_ORDINADOR, useDisseny } from "../disseny";

/** Com està la plaça abans de decidir (el darrer resultat, o els valors inicials). */
export interface EstatPlaca {
  indicadors: IndicatorValues;
  convivencia: number;
  /** Satisfacció de cada perfil després de la darrera decisió (abans de la primera, buit: la inicial). */
  satisfaccio?: Record<string, number>;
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
  const styles = useStyles();
  const { esAmple } = useDisseny();
  const [opcioId, setOpcioId] = useState<string | undefined>();
  const opcio = situacio.opcions.find((o) => o.id === opcioId);
  const { diferit } = seguent;
  const textDiferit = introduccio?.situacioId === situacio.id ? introduccio.text : diferit?.per;

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.contingut, esAmple && styles.contingutAmple]}>
          <View style={styles.capcalera}>
            <Text style={styles.marca}>La Plaça</Text>
            <View style={styles.capcaleraDreta}>
              <Text style={styles.progres}>
                Torn {seguent.torn} de {seguent.torns}
              </Text>
              <BotoMenu />
            </View>
          </View>

          {/* A l'ordinador: la situació a l'esquerra i les opcions a la dreta, a la mateixa alçada. */}
          <View style={esAmple ? styles.columnes : styles.columna}>
            <View style={[styles.columna, esAmple && styles.columnaAmple]}>
              <BarraIndicadors indicadors={indicadors} valors={estat.indicadors} convivencia={estat.convivencia} />

              <View style={[styles.carta, esAmple && styles.cartaAmple]}>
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
            </View>

            <View style={[styles.columna, esAmple && styles.columnaAmple]}>
              <Text style={styles.pregunta}>Què hi fas?</Text>

              <View style={[styles.opcions, esAmple && styles.opcionsAmple]} accessibilityRole="radiogroup">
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
                      style={({ pressed }) => [
                        styles.opcio,
                        esAmple && styles.opcioAmple,
                        triada && styles.opcioTriada,
                        pressed && styles.premut,
                      ]}
                    >
                      <View style={[styles.lletra, triada && styles.lletraTriada]}>
                        <Text style={[styles.lletraText, triada && styles.lletraTextTriada]}>{LLETRES[i] ?? i + 1}</Text>
                      </View>
                      <Text style={[styles.opcioText, triada && styles.opcioTextTriada]}>{o.text}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* A sota, a tot l'ample: la proposta lliure i, centrat, «Decideix». */}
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

          <View style={esAmple && styles.botoAmple}>
            <Boto
              label="Decideix"
              onPress={() => opcio && onDecidir({ opcioId: opcio.id, resposta: opcio.text })}
              disabled={!opcio}
              accessibilityHint="Envia la teva decisió i mostra com hi reacciona la plaça"
            />
          </View>
        </View>
        <Horitzo />
      </ScrollView>
      <ModalInvalidacio invalidacio={invalidacio} onTanca={onTancaInvalidacio} />
      {/* Per sobre de la pantalla, sense desmuntar-la: es conserven l'opció triada i el text de la proposta. */}
      {enviant && (
        <View style={styles.carrega}>
          <PantallaCarrega titol="La plaça està decidint…" frases={FRASES_DECISIO} satisfaccio={estat.satisfaccio} />
        </View>
      )}
    </SafeAreaView>
  );
}

const useStyles = creaEstils((colors) => ({
  carrega: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: "space-between" },
  contingut: {
    padding: spacing.md,
    gap: spacing.md,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  contingutAmple: { maxWidth: MAX_AMPLADA_ORDINADOR, padding: spacing.lg },
  columna: { gap: spacing.md },
  // Les dues columnes s'estiren fins a la mateixa alçada; la carta omple la de l'esquerra.
  columnes: { flexDirection: "row", alignItems: "stretch", gap: spacing.lg },
  columnaAmple: { flex: 1 },
  cartaAmple: { flex: 1 },
  botoAmple: { alignSelf: "center", width: 420, maxWidth: "100%" },
  capcalera: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  capcaleraDreta: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  marca: { ...tipus.titol2, color: colors.text },
  progres: { ...tipus.petit, color: colors.textMuted },
  carta: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
    gap: spacing.sm,
  },
  categoria: { ...tipus.etiqueta, letterSpacing: 0.6, color: colors.accent },
  titol: { ...tipus.titol1, color: colors.text },
  diferit: {
    backgroundColor: colors.track,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  diferitTitol: { ...tipus.minimNegreta, color: colors.accent },
  diferitText: { ...tipus.cosCursiva, color: colors.text },
  contextText: { ...tipus.cosGran, color: colors.text },
  pregunta: { ...tipus.titol3, color: colors.text },
  opcions: { gap: spacing.sm },
  // A l'ordinador, les opcions omplen la columna: la darrera acaba on acaba la carta de la situació.
  opcionsAmple: { flex: 1 },
  opcioAmple: { flex: 1 },
  opcio: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.opcio,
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
  lletraText: { ...tipus.titol3, color: paleta.tinta },
  lletraTextTriada: { color: colors.surInk },
  opcioText: { flex: 1, ...tipus.cos, color: colors.opcioText },
  opcioTextTriada: { ...tipus.cosNegreta, color: paleta.tinta },
  error: { ...tipus.cos, color: colors.error },
}));
