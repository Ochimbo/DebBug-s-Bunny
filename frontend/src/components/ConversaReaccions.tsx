import { useEffect, useRef } from "react";
import { Animated, Easing, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { DecisionReaction, Profile } from "../api/types";
import { canviLabel, estatAnim, tendencia } from "../game/format";
import { useSenseMoviment } from "../senseMoviment";
import { radius, spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { Retrat } from "./Retrat";

/** Temps entre una bafarada i la següent, com si parlessin per torns. */
const CADA_BAFARADA = 350;
const FLETXA = { puja: "▲", baixa: "▼", igual: "■" } as const;
/** «+25», «−10» o «0». */
const diferencia = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0");

/**
 * La cua de la bafarada, que apunta al retrat. Entra 2 punts dins la bafarada per tapar-ne la vora i que quedin
 * unides; la vora només es dibuixa als dos costats de fora.
 */
function Cua({ fons, vora, dreta }: { fons: string; vora: string; dreta: boolean }) {
  return (
    <Svg
      width={14}
      height={16}
      viewBox="0 0 14 16"
      style={[{ position: "absolute", bottom: 12 }, dreta ? { right: -11, transform: [{ scaleX: -1 }] } : { left: -11 }]}
      accessible={false}
    >
      <Path d="M14 1 L1 15 L14 10 Z" fill={fons} />
      <Path d="M13 1 L1 15 L13 10" fill="none" stroke={vora} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

function Bafarada({ reaccio, perfil, ordre }: { reaccio: DecisionReaction; perfil?: Profile; ordre: number }) {
  const styles = useStyles();
  const { colors } = useTema();
  const senseMoviment = useSenseMoviment();
  const entrada = useRef(new Animated.Value(senseMoviment ? 1 : 0)).current;
  useEffect(() => {
    if (senseMoviment) {
      entrada.setValue(1);
      return;
    }
    const animacio = Animated.timing(entrada, {
      toValue: 1,
      duration: 320,
      delay: ordre * CADA_BAFARADA,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animacio.start();
    return () => animacio.stop();
  }, [entrada, ordre, senseMoviment]);

  const { abans, despres } = reaccio.satisfaccio;
  const t = tendencia(despres - abans);
  const colorCanvi = { puja: colors.positive, baixa: colors.negative, igual: colors.neutral }[t];
  // Alternen costat i color, com dues veus d'un diàleg.
  const dreta = ordre % 2 === 1;
  const fons = dreta ? colors.accentSoft : colors.card;
  const translateY = entrada.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });

  return (
    <Animated.View
      style={[styles.fila, dreta && styles.filaDreta, { opacity: entrada, transform: [{ translateY }] }]}
      accessible
      accessibilityLabel={`${reaccio.nom}, ${reaccio.rol}, diu: ${reaccio.opinio}. ${canviLabel("Satisfacció", abans, despres)}. ${reaccio.motiu}`}
    >
      <Retrat
        perfilId={reaccio.perfil}
        avatar={perfil?.personalitzat?.seleccio.avatar}
        emoji={perfil?.emoji}
        mida={48}
        estat={estatAnim(despres)}
      />
      <View style={[styles.bafarada, { backgroundColor: fons }]}>
        <Cua fons={fons} vora={colors.ink} dreta={dreta} />
        <View style={styles.cap}>
          <Text style={styles.nom}>{reaccio.nom}</Text>
          <Text style={[styles.canvi, { color: colorCanvi }]}>
            {FLETXA[t]} {diferencia(despres - abans)}
          </Text>
        </View>
        <Text style={styles.opinio}>{reaccio.opinio}</Text>
        {/* El que no és diàleg (el motiu) va com una nota: barra lateral i cursiva. */}
        <View style={styles.nota}>
          <Text style={styles.motiu}>{reaccio.motiu}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

/** «Què en diuen» al mòbil: les reaccions dels veïns com una conversa amb bafarades que apareixen per torns. */
export function ConversaReaccions({ reaccions, perfils }: { reaccions: DecisionReaction[]; perfils: Map<string, Profile> }) {
  const styles = useStyles();
  return (
    <View style={styles.conversa}>
      {reaccions.map((r, i) => (
        <Bafarada key={r.perfil} reaccio={r} perfil={perfils.get(r.perfil)} ordre={i} />
      ))}
    </View>
  );
}

const useStyles = creaEstils((colors) => ({
  conversa: { gap: spacing.md },
  fila: { flexDirection: "row", alignItems: "flex-end", gap: spacing.md, paddingRight: spacing.lg },
  filaDreta: { flexDirection: "row-reverse", paddingRight: 0, paddingLeft: spacing.lg },
  bafarada: {
    flexShrink: 1,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  cap: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  nom: { ...tipus.titol3, color: colors.text, flexShrink: 1 },
  canvi: { ...tipus.petitNegreta, fontVariant: ["tabular-nums"] },
  opinio: { ...tipus.cos, color: colors.text },
  nota: { borderLeftWidth: 3, borderLeftColor: colors.textMuted, paddingLeft: spacing.sm, marginTop: spacing.xs },
  motiu: { ...tipus.petitCursiva, color: colors.textMuted },
}));
