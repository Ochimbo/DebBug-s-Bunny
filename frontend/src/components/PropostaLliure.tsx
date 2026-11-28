import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { MIN_TOUCH_TARGET, paleta, radius, spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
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

/** Llapis pla (viewBox 24×24), per a la insígnia de la proposta. */
function Llapis({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" accessible={false}>
      <Path d="M15.2 3.6 L20.4 8.8 L9 20.2 L3 21 L3.8 15 Z" fill={color} />
      <Path d="M16.6 2.2 C17.4 1.4 18.6 1.4 19.4 2.2 L21.8 4.6 C22.6 5.4 22.6 6.6 21.8 7.4 L21.4 7.8 L16.2 2.6 Z" fill={color} />
    </Svg>
  );
}

/** Fletxa que gira quan s'obre la caixa. */
function Fletxa({ oberta, color }: { oberta: boolean; color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" accessible={false} style={{ transform: [{ rotate: oberta ? "180deg" : "0deg" }] }}>
      <Path d="M5 8.5 L12 15.5 L19 8.5 L17.2 6.7 L12 11.9 L6.8 6.7 Z" fill={color} />
    </Svg>
  );
}

/**
 * La quarta opció de cada situació: escriure la teva pròpia proposta. Segueix l'estil de les opcions
 * (insígnia ocre amb un llapis en lloc de la lletra) i, en obrir-la, mostra el camp de text i «Proposa».
 */
export function PropostaLliure({ disponible, motiuNoDisponible, bloquejada, enviant, onProposar }: Props) {
  const styles = useStyles();
  const { colors } = useTema();
  const [oberta, setOberta] = useState(false);
  const [text, setText] = useState("");
  const desactivada = !disponible || bloquejada;
  const motiu = bloquejada
    ? "En aquesta situació ja no pots fer cap proposta: tria una de les opcions."
    : (motiuNoDisponible ?? "Les propostes lliures necessiten la IA.");
  const llargada = text.trim().length;
  const massaCurta = llargada < MIN_PROPOSTA;
  const activa = oberta && !desactivada;

  return (
    <View style={[styles.targeta, activa && styles.targetaOberta, desactivada && styles.desactivada]}>
      <Pressable
        onPress={() => setOberta((o) => !o)}
        disabled={desactivada || enviant}
        accessibilityRole="button"
        accessibilityLabel="La teva proposta"
        accessibilityHint={desactivada ? motiu : "Obre un camp per escriure què faries tu"}
        accessibilityState={{ expanded: activa, disabled: desactivada }}
        style={({ pressed }) => [styles.capcalera, pressed && styles.premut]}
      >
        <View style={[styles.insignia, activa && styles.insigniaOberta]}>
          <Llapis color={activa ? colors.surInk : paleta.tinta} />
        </View>
        <View style={styles.capText}>
          <Text style={styles.titol}>La teva proposta</Text>
          <Text style={styles.pista}>{desactivada ? motiu : "Escriu què faries tu"}</Text>
        </View>
        {!desactivada && <Fletxa oberta={activa} color={colors.text} />}
      </Pressable>

      {activa && (
        <View style={styles.cos}>
          <TextInput
            value={text}
            onChangeText={setText}
            editable={!enviant}
            multiline
            maxLength={MAX_PROPOSTA}
            placeholder="Per exemple: posar bancs nous a l'ombra i retirar-ne dos del sol"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="La teva proposta"
            accessibilityHint={`Entre ${MIN_PROPOSTA} i ${MAX_PROPOSTA} caràcters`}
            style={styles.input}
          />
          <View style={styles.peu}>
            <Text style={styles.ajuda}>{massaCurta ? `Mínim ${MIN_PROPOSTA} caràcters` : " "}</Text>
            <Text style={styles.comptador}>
              {text.length}/{MAX_PROPOSTA}
            </Text>
          </View>
          <Boto
            label="Proposa"
            onPress={() => onProposar(text.trim())}
            disabled={massaCurta || enviant}
            accessibilityHint="Envia la teva proposta perquè la valori la plaça"
          />
        </View>
      )}
    </View>
  );
}

const useStyles = creaEstils((colors) => ({
  targeta: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  targetaOberta: { borderColor: paleta.ocre },
  desactivada: { opacity: 0.6 },
  capcalera: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  premut: { opacity: 0.85 },
  insignia: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: paleta.ocre,
    alignItems: "center",
    justifyContent: "center",
  },
  insigniaOberta: { backgroundColor: colors.ink },
  capText: { flex: 1, gap: 2 },
  titol: { ...tipus.cosNegreta, color: colors.text },
  pista: { ...tipus.petit, color: colors.textMuted },
  cos: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  input: {
    minHeight: 110,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing.md,
    ...tipus.cos,
    color: colors.text,
    textAlignVertical: "top",
  },
  peu: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: MIN_TOUCH_TARGET / 2 },
  ajuda: { ...tipus.minim, color: colors.textMuted },
  comptador: { ...tipus.minimNegreta, color: colors.textMuted, fontVariant: ["tabular-nums"] },
}));
