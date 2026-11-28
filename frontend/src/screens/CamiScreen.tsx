import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { GameContent, MediadorDecisio, OpcioCami, ResumApi, TornCami } from "../api/types";
import { Boto } from "../components/Boto";
import { Canvi } from "../components/Canvi";
import { comparaBranca, fraseBranca } from "../game/format";
import { colors, MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, radius, spacing } from "../theme";

interface Props {
  content: GameContent;
  resum?: ResumApi;
  error?: string;
  onReiniciar: () => void;
}

/** Què hauria passat amb una opció no triada: convivència i com hauria acabat cada perfil. */
function Branca({ content, resum, opcio }: { content: GameContent; resum: ResumApi; opcio: OpcioCami }) {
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

/** Lectura neutra del mediador final sobre la partida, els perfils i els contrafactuals. */
function MediadorCard({ resum }: { resum: ResumApi }) {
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
export function CamiScreen({ content, resum, error, onReiniciar }: Props) {
  const [seleccio, setSeleccio] = useState<{ torn: number; opcioId: string } | undefined>();
  const decisionsPerTorn = new Map(
    (resum?.mediador.sortida.decisions ?? []).map((d) => [d.torn, d]),
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.contingut}>
        <Text style={styles.titol} accessibilityRole="header">
          El camí de la teva partida
        </Text>

        {!resum && !error && (
          <View style={styles.esperant}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.subtitol}>Repassant les decisions i preparant el mediador…</Text>
          </View>
        )}
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}

        {resum && (
          <>
            <Text style={styles.subtitol}>
              Convivència final: {resum.real.convivencia}. Toca una opció en gris per veure què hauria passat.
            </Text>
            <MediadorCard resum={resum} />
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
          </>
        )}

        <Boto label="Torna a començar" onPress={onReiniciar} />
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
  titol: { fontSize: 26, fontWeight: "800", color: colors.text },
  subtitol: { fontSize: 16, lineHeight: 22, color: colors.textMuted },
  esperant: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: MIN_TOUCH_TARGET },
  error: { fontSize: 15, lineHeight: 21, color: colors.error },
  mediadorCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  mediadorCapcalera: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  mediadorTitol: { fontSize: 18, fontWeight: "700", color: colors.text },
  fontEtiqueta: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.sm ?? 4,
    textTransform: "uppercase",
  },
  mediadorText: { fontSize: 14, lineHeight: 20, color: colors.text },
  analisiDecisio: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: 2,
    marginTop: spacing.xs,
  },
  analisiEtiqueta: { fontSize: 11, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  analisiText: { fontSize: 14, lineHeight: 20, color: colors.text },
  arbre: { borderLeftWidth: 3, borderLeftColor: colors.accent, marginLeft: spacing.sm },
  fila: { flexDirection: "row", paddingBottom: spacing.lg },
  node: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.accent,
    marginLeft: -8.5,
    marginTop: 2,
  },
  filaCos: { flex: 1, paddingLeft: spacing.md, gap: spacing.xs },
  progres: { fontSize: 12, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  titolFila: { fontSize: 18, fontWeight: "700", color: colors.text },
  diferit: { fontSize: 13, color: colors.textMuted, fontStyle: "italic" },
  opcions: { gap: spacing.xs, marginTop: spacing.xs },
  opcio: { borderRadius: radius.md, padding: spacing.sm, minHeight: MIN_TOUCH_TARGET, justifyContent: "center" },
  opcioTriada: { backgroundColor: colors.accentSoft, borderWidth: 2, borderColor: colors.accent },
  opcioTriadaText: { fontSize: 15, fontWeight: "700", color: colors.text },
  triadaEtiqueta: { fontSize: 12, color: colors.accent, fontWeight: "700" },
  opcioGris: { backgroundColor: colors.track, borderWidth: 1, borderColor: colors.border },
  opcioOberta: { borderColor: colors.textMuted },
  opcioGrisText: { fontSize: 15, color: colors.textMuted },
  branca: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  brancaFrase: { fontSize: 15, lineHeight: 21, fontWeight: "700", color: colors.text },
  etiqueta: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.accent,
    textTransform: "uppercase",
    marginTop: spacing.xs,
  },
  perfil: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  perfilNom: { fontSize: 14, color: colors.text },
  aproximacio: { fontSize: 12, lineHeight: 17, color: colors.textMuted, marginTop: spacing.xs },
});