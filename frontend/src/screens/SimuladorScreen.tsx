import { type ReactNode, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { postSimular } from "../api/client";
import type { GameContent, InvalidacioApi, SimulacioApi } from "../api/types";
import { Boto } from "../components/Boto";
import { ModalInvalidacio } from "../components/ModalInvalidacio";
import { useDisseny } from "../disseny";
import {
  ambIntents,
  comADecisio,
  MAX_INTENTS_SIMULADOR,
  MAX_PROBLEMA,
  MAX_SOLUCIO,
  MIN_PROBLEMA,
  MIN_SOLUCIO,
  potSimular,
} from "../game/simulador";
import { creaEstils, useTema } from "../tema";
import { escenaPlaca, MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, paleta, radius, spacing, tipus } from "../theme";
import { ReaccionsScreen } from "./ReaccionsScreen";

/**
 * Accent propi del «laboratori d'idees», tret del tema: de dia, el blau del Segre de la paleta; de nit, el
 * blau clar del cel del fons de la plaça, perquè contrasti sobre les targetes fosques (≈ 5:1 en tots dos modes).
 */
const ACCENT_LAB = { clar: paleta.segre, fosc: escenaPlaca.clar.celHoritzo } as const;
const AMPLADA_LAB = 920;

function useAccentLab(): string {
  const { esFosc } = useTema();
  return esFosc ? ACCENT_LAB.fosc : ACCENT_LAB.clar;
}

/** Lupa: el problema que es veu a la plaça. */
function Lupa({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" accessible={false}>
      <Circle cx={10} cy={10} r={6} stroke={color} strokeWidth={2.6} fill="none" />
      <Path d="M14.6 14.6 L20.5 20.5" stroke={color} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

/** Bombeta: la idea per resoldre'l. */
function Bombeta({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" accessible={false}>
      <Path d="M12 2.5 A6.5 6.5 0 0 0 8.2 14.3 V16.5 H15.8 V14.3 A6.5 6.5 0 0 0 12 2.5 Z" fill={color} />
      <Rect x={8.8} y={17.8} width={6.4} height={2} rx={1} fill={color} />
      <Rect x={10} y={20.6} width={4} height={1.8} rx={0.9} fill={color} />
    </Svg>
  );
}

/** Fletxa del problema cap a la solució: avall al mòbil, cap a la dreta a l'ordinador. */
function Fletxa({ color, horitzontal }: { color: string; horitzontal: boolean }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", transform: [{ rotate: horitzontal ? "-90deg" : "0deg" }] }}>
      <Svg width={28} height={36} viewBox="0 0 28 36" accessible={false}>
        <Path d="M14 3 V30" stroke={color} strokeWidth={3} strokeLinecap="round" />
        <Path d="M6 22 L14 31 L22 22" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}

interface CampProps {
  pas: string;
  titol: string;
  ajuda: string;
  placeholder: string;
  valor: string;
  onCanvia: (text: string) => void;
  min: number;
  max: number;
  editable: boolean;
  icona: (color: string) => ReactNode;
  omple: boolean;
}

/** Una targeta del laboratori: insígnia amb icona, títol, el camp i el comptador. */
function Camp({ pas, titol, ajuda, placeholder, valor, onCanvia, min, max, editable, icona, omple }: CampProps) {
  const styles = useStyles();
  const { colors } = useTema();
  const accent = useAccentLab();
  const [enfocat, setEnfocat] = useState(false);
  const massaCurt = valor.trim().length < min;
  return (
    <View style={[styles.targeta, omple && styles.omple, enfocat && { borderColor: accent }]}>
      <View style={styles.capTargeta}>
        <View style={[styles.insignia, { backgroundColor: accent }]}>{icona(colors.surInk)}</View>
        <View style={styles.capText}>
          <Text style={[styles.pas, { color: accent }]}>{pas}</Text>
          <Text style={styles.titolCamp} accessibilityRole="header">
            {titol}
          </Text>
        </View>
      </View>
      <TextInput
        value={valor}
        onChangeText={onCanvia}
        editable={editable}
        multiline
        maxLength={max}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={titol}
        accessibilityHint={`${ajuda} Entre ${min} i ${max} caràcters.`}
        onFocus={() => setEnfocat(true)}
        onBlur={() => setEnfocat(false)}
        style={[styles.input, enfocat && { borderColor: accent }]}
      />
      <View style={styles.peuCamp}>
        <Text style={styles.ajuda}>{massaCurt ? `Mínim ${min} caràcters` : ajuda}</Text>
        <Text style={styles.comptador}>
          {valor.length}/{max}
        </Text>
      </View>
    </View>
  );
}

interface Props {
  content: GameContent;
  onTanca: () => void;
}

/**
 * «💡 Prova la teva idea»: un laboratori apart del mandat. S'escriu un problema i una solució, i es veu com
 * afectaria la gent en un sol torn des de l'inici. El resultat es mostra a la pantalla de reaccions de
 * sempre, i no es desa enlloc.
 */
export function SimuladorScreen({ content, onTanca }: Props) {
  const styles = useStyles();
  const { esAmple } = useDisseny();
  const { colors } = useTema();
  const accent = useAccentLab();
  const maxProblema = content.simulador?.maxProblema ?? MAX_PROBLEMA;
  const maxSolucio = content.simulador?.maxSolucio ?? MAX_SOLUCIO;
  const [problema, setProblema] = useState("");
  const [solucio, setSolucio] = useState("");
  const [enviant, setEnviant] = useState(false);
  const [error, setError] = useState<string>();
  const [resultat, setResultat] = useState<SimulacioApi>();
  const [invalidacio, setInvalidacio] = useState<InvalidacioApi>();
  const [intentsInvalids, setIntentsInvalids] = useState(0);
  const bloquejat = intentsInvalids >= MAX_INTENTS_SIMULADOR;

  const simula = async () => {
    if (!potSimular(problema, solucio, intentsInvalids) || enviant) return;
    setEnviant(true);
    setError(undefined);
    try {
      const resposta = await postSimular(problema.trim(), solucio.trim());
      if ("invalidacio" in resposta) {
        const amb = ambIntents(resposta, intentsInvalids);
        setIntentsInvalids(amb.intentsInvalids);
        setInvalidacio(amb.invalidacio);
        return;
      }
      setIntentsInvalids(0);
      setResultat(resposta);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ara no podem simular la idea, torna-ho a provar.");
    } finally {
      setEnviant(false);
    }
  };

  if (resultat) {
    return (
      <ReaccionsScreen
        content={content}
        situacio={resultat.situacio}
        resposta={resultat.proposta.text}
        resultat={comADecisio(resultat)}
        textBoto="Prova una altra idea"
        onSeguent={() => {
          setResultat(undefined);
          setSolucio("");
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <View style={[styles.capcalera, esAmple && styles.amplaAmple]}>
        <Text style={styles.titol} accessibilityRole="header">
          Laboratori d'idees
        </Text>
        <Boto variant="secundari" label="Tanca" onPress={onTanca} disabled={enviant} />
      </View>
      <ScrollView contentContainerStyle={[styles.cos, esAmple && styles.amplaAmple]} keyboardShouldPersistTaps="handled">
        {/* La mateixa bombeta que la targeta «La teva idea», en lloc d'un emoji. */}
        <View style={styles.kickerFila}>
          <View style={[styles.insignia, { backgroundColor: accent }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Bombeta color={colors.surInk} />
          </View>
          <Text style={[styles.kicker, { color: accent }]}>Prova la teva idea</Text>
        </View>
        <Text style={styles.intro}>
          Escriu què passa a la plaça i què hi faries. Veuràs com ho viuria cada veí. És una prova: no compta
          per a cap partida.
        </Text>

        <View style={[styles.parella, esAmple && styles.parellaAmple]}>
          <Camp
            pas="El problema"
            titol="Què passa a la plaça?"
            ajuda="Descriu-ho com ho veus."
            placeholder="Per exemple: la plaça està molt buida a l'hivern"
            valor={problema}
            onCanvia={setProblema}
            min={MIN_PROBLEMA}
            max={maxProblema}
            editable={!enviant}
            icona={(color) => <Lupa color={color} />}
            omple={esAmple}
          />
          <Fletxa color={accent} horitzontal={esAmple} />
          <Camp
            pas="La teva idea"
            titol="Què hi faries?"
            ajuda="Una mesura concreta."
            placeholder="Per exemple: muntar-hi un arbre de Nadal amb activitats"
            valor={solucio}
            onCanvia={setSolucio}
            min={MIN_SOLUCIO}
            max={maxSolucio}
            editable={!enviant}
            icona={(color) => <Bombeta color={color} />}
            omple={esAmple}
          />
        </View>

        {enviant && (
          <View style={styles.estat} accessibilityLiveRegion="polite">
            <ActivityIndicator color={accent} />
            <Text style={styles.estatText}>Preparant la plaça i preguntant als veïns…</Text>
          </View>
        )}
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
        {bloquejat && (
          <Text style={styles.avisBloqueig}>Per ara no pots provar més idees. Tanca el laboratori i torna-hi més tard.</Text>
        )}

        <View style={esAmple && styles.botoAmple}>
          <Boto
            label="Veure com afecta la gent"
            onPress={simula}
            disabled={!potSimular(problema, solucio, intentsInvalids) || enviant}
            accessibilityHint="La IA prepara la situació i et mostra com ho viuria cada veí"
          />
        </View>
      </ScrollView>
      <ModalInvalidacio invalidacio={invalidacio} onTanca={() => setInvalidacio(undefined)} />
    </SafeAreaView>
  );
}

const useStyles = creaEstils((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  capcalera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderColor: colors.border,
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: "center",
  },
  amplaAmple: { maxWidth: AMPLADA_LAB },
  titol: { ...tipus.titol2, color: colors.text, flexShrink: 1 },
  cos: {
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.lg,
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: "center",
  },
  kickerFila: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  kicker: { ...tipus.etiquetaForta },
  intro: { ...tipus.cosGran, color: colors.text },
  parella: { gap: spacing.sm },
  parellaAmple: { flexDirection: "row", alignItems: "stretch" },
  targeta: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
    gap: spacing.sm,
  },
  omple: { flex: 1 },
  capTargeta: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  insignia: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  capText: { flex: 1, gap: 2 },
  pas: { ...tipus.etiquetaForta },
  titolCamp: { ...tipus.cosNegreta, color: colors.text },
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
  peuCamp: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: MIN_TOUCH_TARGET / 2 },
  ajuda: { ...tipus.minim, color: colors.textMuted, flexShrink: 1 },
  comptador: { ...tipus.minimNegreta, color: colors.textMuted, fontVariant: ["tabular-nums"] },
  estat: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  estatText: { ...tipus.cos, color: colors.textMuted },
  error: { ...tipus.cosNegreta, color: colors.error },
  avisBloqueig: {
    ...tipus.cos,
    color: colors.warningText,
    backgroundColor: colors.warningBackground,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  botoAmple: { alignSelf: "center", minWidth: 360 },
}));
