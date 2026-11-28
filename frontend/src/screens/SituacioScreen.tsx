import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Scenario } from "../api/types";
import { Boto } from "../components/Boto";
import { MAX_RESPOSTA, PERMET_TEXT_LLIURE } from "../game/config";
import { colors, MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, radius, spacing } from "../theme";

interface Props {
  situacio: Scenario;
  numero: number;
  total: number;
  enviant: boolean;
  error?: string;
  onDecidir: (resposta: string) => void;
}

/** Una situació de la plaça: la persona que juga tria una opció o escriu la seva proposta. */
export function SituacioScreen({ situacio, numero, total, enviant, error, onDecidir }: Props) {
  const [opcioId, setOpcioId] = useState<string | undefined>();
  const [text, setText] = useState("");

  const opcio = situacio.opcions.find((o) => o.id === opcioId);
  const resposta = opcio ? opcio.text : text.trim();
  const potDecidir = resposta.length > 0 && !enviant;

  const triaOpcio = (id: string) => {
    setOpcioId(id);
    setText("");
  };
  const escriu = (valor: string) => {
    setText(valor);
    setOpcioId(undefined);
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.contingut} keyboardShouldPersistTaps="handled">
          <Text style={styles.progres}>
            Situació {numero} de {total}
          </Text>
          <Text style={styles.titol} accessibilityRole="header">
            {situacio.titol}
          </Text>
          <View style={styles.context}>
            <Text style={styles.contextText}>{situacio.context}</Text>
          </View>

          <Text style={styles.pregunta}>Què hi fas?</Text>

          {situacio.opcions.length > 0 && (
            <View style={styles.opcions} accessibilityRole="radiogroup">
              {situacio.opcions.map((o) => {
                const triada = o.id === opcioId;
                return (
                  <Pressable
                    key={o.id}
                    onPress={() => triaOpcio(o.id)}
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
          )}

          {PERMET_TEXT_LLIURE && (
            <View style={styles.lliure}>
              <Text style={styles.etiqueta}>
                {situacio.opcions.length > 0 ? "O escriu la teva proposta" : "Escriu la teva proposta"}
              </Text>
              <TextInput
                value={text}
                onChangeText={escriu}
                editable={!enviant}
                multiline
                maxLength={MAX_RESPOSTA}
                placeholder="Per exemple: que les terrasses tanquin a les 23 h entre setmana"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="La teva proposta"
                style={styles.input}
              />
              <Text style={styles.comptador}>
                {text.length}/{MAX_RESPOSTA}
              </Text>
            </View>
          )}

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
              onPress={() => onDecidir(resposta)}
              disabled={!potDecidir}
              accessibilityHint="Envia la teva decisió i mostra com hi reacciona la plaça"
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
  lliure: { gap: spacing.xs },
  etiqueta: { fontSize: 14, fontWeight: "700", color: colors.textMuted },
  input: {
    minHeight: 96,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
    textAlignVertical: "top",
  },
  comptador: { alignSelf: "flex-end", fontSize: 12, color: colors.textMuted },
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
