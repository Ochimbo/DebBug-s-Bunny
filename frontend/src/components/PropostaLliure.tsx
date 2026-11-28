import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, fonts, MIN_TOUCH_TARGET, radius, spacing } from "../theme";
import { Boto } from "./Boto";

export const MAX_PROPOSTA = 280;
export const MIN_PROPOSTA = 10;

interface Props {
  /** `false` si el backend no té IA (p. ex. AI_MODE=reserva). */
  disponible: boolean;
  motiuNoDisponible?: string;
  /** Bloquejada en aquesta situació (proposta ofensiva o 3 intents invàlids). */
  bloquejada: boolean;
  enviant: boolean;
  onProposar: (text: string) => void;
}

/** 4a targeta, sota les 3 opcions: «✍️ La teva proposta». */
export function PropostaLliure({ disponible, motiuNoDisponible, bloquejada, enviant, onProposar }: Props) {
  const [oberta, setOberta] = useState(false);
  const [text, setText] = useState("");
  const desactivada = !disponible || bloquejada;
  const motiu = bloquejada
    ? "Proposta lliure no disponible en aquesta situació"
    : (motiuNoDisponible ?? "Les propostes lliures necessiten la IA.");

  return (
    <View style={[styles.targeta, desactivada && styles.desactivada]}>
      <Pressable
        onPress={() => setOberta((o) => !o)}
        disabled={desactivada || enviant}
        accessibilityRole="button"
        accessibilityState={{ expanded: oberta, disabled: desactivada }}
        style={styles.capcalera}
      >
        <Text style={styles.titol}>✍️ La teva proposta</Text>
        {desactivada && <Text style={styles.motiu}>{motiu}</Text>}
      </Pressable>

      {oberta && !desactivada && (
        <View style={styles.cos}>
          <TextInput
            value={text}
            onChangeText={setText}
            editable={!enviant}
            multiline
            maxLength={MAX_PROPOSTA}
            placeholder="Què faries tu?"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Què faries tu?"
            style={styles.input}
          />
          <Text style={styles.comptador}>
            {text.length}/{MAX_PROPOSTA}
          </Text>
          {enviant ? (
            <View style={styles.esperant} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.motiu}>Els veïns s'ho estan pensant…</Text>
            </View>
          ) : (
            <Boto
              label="Proposar"
              onPress={() => onProposar(text.trim())}
              disabled={text.trim().length < MIN_PROPOSTA}
              accessibilityHint="Envia la teva proposta perquè la valori la plaça"
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  targeta: { borderRadius: radius.md, borderWidth: 2, borderColor: colors.ink, borderStyle: "dashed", backgroundColor: colors.card },
  desactivada: { opacity: 0.6 },
  capcalera: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center", padding: spacing.md, gap: spacing.xs },
  titol: { fontFamily: fonts.textNegreta, fontSize: 17, color: colors.text },
  motiu: { fontFamily: fonts.text, fontSize: 15, color: colors.textMuted },
  cos: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  input: {
    minHeight: 96,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing.md,
    fontFamily: fonts.text,
    fontSize: 16,
    color: colors.text,
    textAlignVertical: "top",
  },
  comptador: { alignSelf: "flex-end", fontFamily: fonts.text, fontSize: 13, color: colors.textMuted },
  esperant: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: MIN_TOUCH_TARGET },
});
