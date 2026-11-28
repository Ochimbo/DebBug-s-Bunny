import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Introduccio, Scenario, SeguentApi } from "../api/types";
import { Boto } from "../components/Boto";
import type { Decisio } from "../game/useJoc";
import { colors, MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, radius, spacing } from "../theme";

interface Props {
  situacio: Scenario;
  seguent: SeguentApi;
  /** Introducció de la IA si la situació arriba per una decisió antiga (si no, es mostra la frase de reserva). */
  introduccio: Introduccio | null;
  enviant: boolean;
  error?: string;
  onDecidir: (decisio: Decisio) => void;
}

/** Una situació de la plaça: la persona que juga tria una de les opcions de la biblioteca. */
export function SituacioScreen({ situacio, seguent, introduccio, enviant, error, onDecidir }: Props) {
  const [opcioId, setOpcioId] = useState<string | undefined>();
  const opcio = situacio.opcions.find((o) => o.id === opcioId);
  const { diferit } = seguent;
  const textDiferit = introduccio?.situacioId === situacio.id ? introduccio.text : diferit?.per;

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.contingut}>
        <Text style={styles.progres}>
          Situació {seguent.torn} de {seguent.torns} · {situacio.categoria}
        </Text>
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
        <View style={styles.context}>
          <Text style={styles.contextText}>{situacio.context}</Text>
        </View>

        <Text style={styles.pregunta}>Què hi fas?</Text>

        <View style={styles.opcions} accessibilityRole="radiogroup">
          {situacio.opcions.map((o) => {
            const triada = o.id === opcioId;
            return (
              <Pressable
                key={o.id}
                onPress={() => setOpcioId(o.id)}
                disabled={enviant}
                accessibilityRole="radio"
                accessibilityState={{ checked: triada, disabled: enviant }}
                style={[styles.opcio, triada && styles.opcioTriada]}
              >
                <Text style={[styles.opcioText, triada && styles.opcioTextTriada]}>{o.text}</Text>
              </Pressable>
            );
          })}
        </View>

        {error && (
          <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}

        {enviant ? (
          <View style={styles.esperant} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.esperantText}>La plaça s'ho està pensant…</Text>
          </View>
        ) : (
          <Boto
            label="Decideix"
            onPress={() => opcio && onDecidir({ opcioId: opcio.id, resposta: opcio.text })}
            disabled={!opcio}
            accessibilityHint="Envia la teva decisió i mostra com hi reacciona la plaça"
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  contingut: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.md,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  progres: { fontSize: 13, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  titol: { fontSize: 26, fontWeight: "800", color: colors.text },
  diferit: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    padding: spacing.md,
    gap: spacing.xs,
  },
  diferitTitol: { fontSize: 13, fontWeight: "700", color: colors.accent },
  diferitText: { fontSize: 16, lineHeight: 23, color: colors.text, fontStyle: "italic" },
  context: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  contextText: { fontSize: 17, lineHeight: 25, color: colors.text },
  pregunta: { fontSize: 18, fontWeight: "700", color: colors.text },
  opcions: { gap: spacing.sm },
  opcio: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
  },
  opcioTriada: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  opcioText: { fontSize: 16, lineHeight: 22, color: colors.text },
  opcioTextTriada: { fontWeight: "700" },
  error: { fontSize: 15, lineHeight: 21, color: colors.error },
  esperant: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
  },
  esperantText: { fontSize: 16, color: colors.textMuted },
});
