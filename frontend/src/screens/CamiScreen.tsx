import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { GameContent, MediadorDecisio, OpcioCami, ResumApi, TornCami } from "../api/types";
import { Boto } from "../components/Boto";
import { Canvi } from "../components/Canvi";
import { BotoMenu } from "../components/Menu";
import { IconaIndicador } from "../components/IconaIndicador";
import { PantallaCarrega } from "../components/PantallaCarrega";
import { Retrat } from "../components/Retrat";
import { comparaBranca, estatAnim, fraseBranca } from "../game/format";
import { LLINDAR_ALERTA, MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, paleta, radius, spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { MAX_AMPLADA_ORDINADOR, useDisseny } from "../disseny";

interface Props {
  content: GameContent;
  resum?: ResumApi;
  error?: string;
  onReiniciar: () => void;
  /** Satisfacció de cada perfil abans del balanç, per a la cara dels personatges mentre es carrega. */
  satisfaccio?: Record<string, number>;
}

/** Què hauria passat amb una opció no triada: convivència i com hauria acabat cada perfil. */
function Branca({ content, resum, opcio }: { content: GameContent; resum: ResumApi; opcio: OpcioCami }) {
  const styles = useStyles();
  const branca = opcio.branca;
  if (!branca) return null;
  return (
    <View style={styles.branca} accessibilityLiveRegion="polite">
      <Text style={styles.brancaFrase}>
        {fraseBranca(opcio.text, branca.convivencia, resum.real.convivencia)}
      </Text>
      <Text style={styles.etiqueta}>Com hauria acabat cada perfil (real → alternativa)</Text>
      {comparaBranca(content.perfils, resum.real.satisfaccio, branca.satisfaccio).map((p) => (
        <View key={p.perfil} style={styles.perfil}>
          <Text style={styles.perfilNom}>{p.nom}</Text>
          <Canvi nom={`Satisfacció de ${p.nom}`} abans={p.real} despres={p.branca} />
        </View>
      ))}
      {branca.aproximacions.length > 0 && (
        <Text style={styles.aproximacio}>
          Aproximat: {branca.aproximacions.join(" ")} La decisió canviada es compta sense el matís de la IA.
        </Text>
      )}
    </View>
  );
}

/** Mentre el mediador prepara el balanç de la partida. */
const FRASES_BALANC = [
  "Com has pres les teves decisions?",
  "La plaça fa memòria del que ha passat.",
  "Cada veí fa balanç a la seva manera.",
  "Qui hi ha guanyat i qui s'ha quedat enrere?",
  "Què hauria passat si haguessis triat diferent?",
  "El mediador repassa el teu camí.",
  "Quin serà el veredicte de la plaça?",
];

/** Com acaba la plaça d'un cop d'ull: el rosetó de la convivència i la satisfacció final de cada perfil. */
function Final({ content, resum }: { content: GameContent; resum: ResumApi }) {
  const styles = useStyles();
  const { colors } = useTema();
  const { esAmple } = useDisseny();
  const conv = resum.real.convivencia;
  return (
    <View style={styles.final}>
      <View
        style={styles.convivencia}
        accessible
        accessibilityLabel={`Convivència final: ${conv} de 100${conv <= LLINDAR_ALERTA ? ", en alerta" : ""}`}
      >
        <IconaIndicador id="convivencia" valor={conv} mida={64} />
        <View>
          <Text style={styles.convivenciaEtiqueta}>Convivència final</Text>
          <Text style={styles.convivenciaValor}>{conv}%</Text>
        </View>
      </View>
      <View style={styles.perfils}>
        {content.perfils.map((p) => {
          const valor = resum.real.satisfaccio[p.id] ?? 0;
          return (
            <View
              key={p.id}
              style={[styles.perfilFinal, esAmple && styles.perfilFinalAmple]}
              accessible
              accessibilityLabel={`${p.nom}, ${p.rol}: acaba amb una satisfacció de ${valor} de 100`}
            >
              <Retrat
                perfilId={p.id}
                avatar={p.personalitzat?.seleccio.avatar}
                emoji={p.emoji}
                mida={esAmple ? 160 : 104}
                estat={estatAnim(valor)}
              />
              <Text style={styles.perfilFinalNom}>{p.nom}</Text>
              <Text style={styles.perfilFinalRol} numberOfLines={2}>
                {p.rol}
              </Text>
              <Text style={[styles.perfilFinalValor, valor <= LLINDAR_ALERTA && { color: colors.alerta }]}>{valor}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Text fix que relaciona la partida amb el marc del repte; no depèn de la IA. */
const TEXT_PACTE =
  "Aquest joc s'emmarca en el Pacte per la Convivència i el Civisme de Lleida. " +
  "El que has viscut n'és el punt de partida: la plaça és un espai compartit, i cada decisió " +
  "reparteix guanys i renúncies entre persones amb necessitats, interessos i percepcions diferents. " +
  "Conviure no vol dir que tothom quedi content, sinó buscar equilibris i assumir-ne les conseqüències.";

/** Lectura neutra del mediador final sobre la partida, els perfils i els contrafactuals. */
function MediadorCard({ resum }: { resum: ResumApi }) {
  const styles = useStyles();
  const { source, sortida } = resum.mediador;
  return (
    <View style={styles.mediadorCard}>
      <View style={styles.mediadorCapcalera}>
        <Text style={styles.mediadorTitol} accessibilityRole="header">
          Lectura del mediador
        </Text>
        <Text style={styles.fontEtiqueta}>{source === "ia" ? "IA" : "Reserva"}</Text>
      </View>

      <Text style={styles.mediadorText}>{sortida.sintesi}</Text>

      <Text style={styles.etiqueta}>Perspectives en joc</Text>
      <Text style={styles.mediadorText}>{sortida.perspectives}</Text>

      <Text style={styles.etiqueta}>Què hauria canviat (contrafactuals)</Text>
      <Text style={styles.mediadorText}>{sortida.contrafactuals}</Text>

      <Text style={styles.etiqueta}>Pacte per la Convivència i el Civisme</Text>
      <Text style={styles.mediadorText}>{TEXT_PACTE}</Text>
    </View>
  );
}

/** Una fila de l'arbre: la situació, l'opció triada destacada i les altres en gris. */
function Fila({
  content,
  resum,
  torn,
  analisiMediador,
  seleccionada,
  onSelecciona,
}: {
  content: GameContent;
  resum: ResumApi;
  torn: TornCami;
  analisiMediador?: MediadorDecisio;
  seleccionada: string | undefined;
  onSelecciona: (opcioId: string | undefined) => void;
}) {
  const styles = useStyles();
  const opcioSeleccionada = torn.opcions.find((o) => o.opcioId === seleccionada);
  return (
    <View style={styles.fila}>
      <View style={styles.node} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      <View style={styles.filaCos}>
        <Text style={styles.progres}>
          Torn {torn.torn} · {torn.categoria}
        </Text>
        <Text style={styles.titolFila} accessibilityRole="header">
          {torn.titol}
        </Text>
        {torn.diferit && (
          <Text style={styles.diferit}>Va arribar per la teva decisió a «{torn.diferit.origen.titol}».</Text>
        )}
        <View style={styles.opcions}>
          {torn.opcions.map((o) =>
            o.triada ? (
              <View key={o.opcioId} style={[styles.opcio, styles.opcioTriada]}>
                <Text style={styles.opcioTriadaText}>● {o.text}</Text>
                <Text style={styles.triadaEtiqueta}>La teva decisió</Text>
              </View>
            ) : (
              <Pressable
                key={o.opcioId}
                onPress={() => onSelecciona(seleccionada === o.opcioId ? undefined : o.opcioId)}
                accessibilityRole="button"
                accessibilityState={{ expanded: seleccionada === o.opcioId }}
                accessibilityHint="Mostra què hauria passat amb aquesta opció"
                style={[styles.opcio, styles.opcioGris, seleccionada === o.opcioId && styles.opcioOberta]}
              >
                <Text style={styles.opcioGrisText}>○ {o.text}</Text>
              </Pressable>
            ),
          )}
        </View>
        {analisiMediador && (
          <View style={styles.analisiDecisio}>
            <Text style={styles.analisiEtiqueta}>Mediador · impacte en els perfils</Text>
            <Text style={styles.analisiText}>{analisiMediador.analisi}</Text>
          </View>
        )}
        {opcioSeleccionada && <Branca content={content} resum={resum} opcio={opcioSeleccionada} />}
      </View>
    </View>
  );
}

/** Pantalla final: el camí de la partida com un arbre, lectura del mediador i contrafactuals. */
export function CamiScreen({ content, resum, error, onReiniciar, satisfaccio }: Props) {
  const styles = useStyles();
  const { esAmple } = useDisseny();
  const [seleccio, setSeleccio] = useState<{ torn: number; opcioId: string } | undefined>();
  const decisionsPerTorn = new Map(
    (resum?.mediador.sortida.decisions ?? []).map((d) => [d.torn, d]),
  );

  if (!resum && !error) {
    return (
      <PantallaCarrega
        titol="La plaça fa balanç…"
        frases={FRASES_BALANC}
        personatges={content.perfils}
        satisfaccio={satisfaccio}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={[styles.contingut, esAmple && styles.contingutAmple]}>
        <View style={styles.filaTitol}>
          <Text style={styles.titol} accessibilityRole="header">
            El camí de la teva partida
          </Text>
          <BotoMenu />
        </View>
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}

        {resum && (
          // A l'ordinador, dues columnes: el balanç a l'esquerra i el camí de decisions a la dreta.
          <View style={esAmple ? styles.columnes : styles.columna}>
            <View style={[styles.columna, esAmple && styles.columnaBalanc]}>
              <Final content={content} resum={resum} />
              <MediadorCard resum={resum} />
            </View>
            <View style={[styles.columna, esAmple && styles.columnaCami]}>
              <Text style={styles.seccio} accessibilityRole="header">
                El camí de les decisions
              </Text>
              <Text style={styles.subtitol}>Toca una opció en gris per veure què hauria passat.</Text>
              <View style={styles.arbre}>
                {resum.cami.map((torn) => (
                  <Fila
                    key={torn.torn}
                    content={content}
                    resum={resum}
                    torn={torn}
                    analisiMediador={decisionsPerTorn.get(torn.torn)}
                    seleccionada={seleccio?.torn === torn.torn ? seleccio.opcioId : undefined}
                    onSelecciona={(opcioId) => setSeleccio(opcioId ? { torn: torn.torn, opcioId } : undefined)}
                  />
                ))}
              </View>
            </View>
          </View>
        )}

        <View style={esAmple && styles.botoAmple}>
          <Boto label="Torna a començar" onPress={onReiniciar} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = creaEstils((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  contingut: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.md,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  contingutAmple: { maxWidth: MAX_AMPLADA_ORDINADOR, padding: spacing.lg },
  columna: { gap: spacing.md },
  columnes: { flexDirection: "row", alignItems: "flex-start", gap: spacing.lg },
  columnaBalanc: { flex: 1 },
  columnaCami: { flex: 1.2 },
  botoAmple: { alignSelf: "center", width: 420, maxWidth: "100%" },
  filaTitol: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  titol: { ...tipus.titol1, color: colors.text, flex: 1 },
  subtitol: { ...tipus.cos, color: colors.textMuted },
  seccio: { ...tipus.titol2, color: colors.text, marginTop: spacing.sm },
  error: { ...tipus.cos, color: colors.error },
  final: { gap: spacing.md },
  convivencia: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: spacing.md,
    backgroundColor: colors.track,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  convivenciaEtiqueta: { ...tipus.etiqueta, color: colors.textMuted },
  convivenciaValor: { ...tipus.display, color: colors.text, fontVariant: ["tabular-nums"] },
  perfils: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", rowGap: spacing.md },
  // A l'ordinador, retrats grans de 2 en 2 (2, 2 i 1, centrat).
  perfilFinalAmple: { width: "50%" },
  perfilFinal: { width: "33.33%", minWidth: 112, alignItems: "center", gap: 2, paddingHorizontal: spacing.xs },
  perfilFinalNom: { ...tipus.titol3, color: colors.text, marginTop: spacing.xs, textAlign: "center" },
  perfilFinalRol: { ...tipus.minim, color: colors.textMuted, textAlign: "center" },
  perfilFinalValor: { ...tipus.xifra, color: colors.text, fontVariant: ["tabular-nums"] },
  mediadorCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
    gap: spacing.xs,
  },
  mediadorCapcalera: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  mediadorTitol: { ...tipus.titol2, color: colors.text },
  fontEtiqueta: {
    ...tipus.minimNegreta,
    color: colors.surInk,
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: "hidden",
  },
  mediadorText: { ...tipus.cos, color: colors.text },
  analisiDecisio: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: 2,
    marginTop: spacing.xs,
  },
  analisiEtiqueta: { ...tipus.etiqueta, color: colors.accent },
  analisiText: { ...tipus.cos, color: colors.text },
  arbre: { borderLeftWidth: 3, borderLeftColor: colors.ink, marginLeft: spacing.sm },
  fila: { flexDirection: "row", paddingBottom: spacing.lg },
  node: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: paleta.ocre,
    borderWidth: 2,
    borderColor: colors.ink,
    marginLeft: -9.5,
    marginTop: 2,
  },
  filaCos: { flex: 1, paddingLeft: spacing.md, gap: spacing.xs },
  progres: { ...tipus.etiqueta, letterSpacing: 0.6, color: colors.accent },
  titolFila: { ...tipus.titol3, color: colors.text },
  diferit: { ...tipus.petitCursiva, color: colors.textMuted },
  opcions: { gap: spacing.xs, marginTop: spacing.xs },
  opcio: { borderRadius: radius.md, padding: spacing.sm, minHeight: MIN_TOUCH_TARGET, justifyContent: "center" },
  opcioTriada: { backgroundColor: paleta.ocre, borderWidth: 2, borderColor: colors.ink },
  opcioTriadaText: { ...tipus.cosNegreta, color: paleta.tinta },
  triadaEtiqueta: { ...tipus.minimNegreta, color: paleta.tinta },
  opcioGris: { backgroundColor: colors.track, borderWidth: 1, borderColor: colors.border },
  opcioOberta: { borderColor: colors.ink, borderWidth: 2 },
  opcioGrisText: { ...tipus.cos, color: colors.textMuted },
  branca: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
    gap: spacing.xs,
  },
  brancaFrase: { ...tipus.cosNegreta, color: colors.text },
  etiqueta: { ...tipus.etiqueta, color: colors.accent, marginTop: spacing.xs },
  perfil: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  perfilNom: { ...tipus.cos, color: colors.text },
  aproximacio: { ...tipus.minim, color: colors.textMuted, marginTop: spacing.xs },
}));
