import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { DecisionResult, GameContent, Scenario } from "../api/types";
import { Boto } from "../components/Boto";
import { IndicatorList } from "../components/IndicatorList";
import { ReactionCard } from "../components/ReactionCard";
import { FALLBACK_REASONS } from "../game/format";
import { colors, MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, radius, spacing } from "../theme";

interface Props {
  content: GameContent;
  situacio: Scenario;
  resposta: string;
  resultat: DecisionResult;
  onSeguent: () => void;
}

/** Plegable amb les regles de l'arbre que s'han activat i, si n'hi ha, la decisió antiga que ho ha portat. */
function PerQue({ resultat }: { resultat: DecisionResult }) {
  const [obert, setObert] = useState(false);
  const { regles, diferit } = resultat;
  return (
    <View style={styles.perQue}>
      <Pressable
        onPress={() => setObert((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: obert }}
        style={styles.perQueBoto}
      >
        <Text style={styles.perQueTitol}>
          {obert ? "▾" : "▸"} Per què ha passat això
        </Text>
      </Pressable>
      {obert && (
        <View style={styles.perQueCos}>
          {diferit && (
            <Text style={styles.perQueText}>
              Aquesta situació arriba per la teva decisió del torn {diferit.origen.torn} («{diferit.origen.titol}»:{" "}
              {diferit.origen.opcio}). {diferit.per}
            </Text>
          )}
          {regles.map((regla) => (
            <Text key={regla} style={styles.perQueText}>
              • {regla}
            </Text>
          ))}
          {regles.length === 0 && (
            <Text style={styles.perQueText}>
              Cap decisió anterior ni l'estat del barri no han canviat l'efecte d'aquesta opció.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

function AvisReserva({ resultat }: { resultat: DecisionResult }) {
  if (resultat.source !== "reserva") return null;
  const motiu = resultat.motiuReserva ? FALLBACK_REASONS[resultat.motiuReserva] : "";
  return (
    <View style={styles.avis} accessibilityRole="alert">
      <Text style={styles.avisTitol}>Resposta de reserva</Text>
      <Text style={styles.avisText}>
        {motiu} Les reaccions són genèriques i els números no canvien.
      </Text>
    </View>
  );
}

function AvisNoValida({ resultat }: { resultat: DecisionResult }) {
  if (resultat.valida) return null;
  return (
    <View style={styles.avis} accessibilityRole="alert">
      <Text style={styles.avisTitol}>Aquesta proposta no compta</Text>
      <Text style={styles.avisText}>{resultat.interpretacio} Els números no canvien.</Text>
    </View>
  );
}

/** Què passa a la plaça després de la decisió: conseqüència, reaccions i indicadors. */
export function ReaccionsScreen({ content, situacio, resposta, resultat, onSeguent }: Props) {
  const esUltima = resultat.seguent === null;
  const perfils = new Map(content.perfils.map((p) => [p.id, p]));
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.contingut}>
        <Text style={styles.progres}>{situacio.titol}</Text>
        <Text style={styles.decisio}>Has decidit: «{resposta}»</Text>

        <AvisReserva resultat={resultat} />
        <AvisNoValida resultat={resultat} />

        <Text style={styles.seccio} accessibilityRole="header">
          Què passa a la plaça
        </Text>
        <View style={styles.consequencia}>
          <Text style={styles.consequenciaText}>{resultat.consequencia}</Text>
        </View>
        <PerQue resultat={resultat} />

        <Text style={styles.seccio} accessibilityRole="header">
          Què en diuen
        </Text>
        <View style={styles.llista}>
          {resultat.reaccions.map((r) => (
            <ReactionCard key={r.perfil} reaccio={r} perfil={perfils.get(r.perfil)} />
          ))}
        </View>

        <Text style={styles.seccio} accessibilityRole="header">
          Com queda la plaça
        </Text>
        <IndicatorList
          indicadors={content.indicadors}
          abans={resultat.indicadors.abans}
          despres={resultat.indicadors.despres}
          convivencia={resultat.convivencia}
        />

        <Boto label={esUltima ? "Veure el camí de la partida" : "Situació següent"} onPress={onSeguent} />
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
  decisio: { fontSize: 16, lineHeight: 22, color: colors.textMuted, fontStyle: "italic" },
  seccio: { fontSize: 20, fontWeight: "800", color: colors.text, marginTop: spacing.sm },
  consequencia: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    padding: spacing.md,
  },
  consequenciaText: { fontSize: 17, lineHeight: 25, color: colors.text },
  llista: { gap: spacing.md },
  perQue: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  perQueBoto: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center", paddingHorizontal: spacing.md },
  perQueTitol: { fontSize: 15, fontWeight: "700", color: colors.accent },
  perQueCos: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.xs },
  perQueText: { fontSize: 14, lineHeight: 20, color: colors.text },
  avis: {
    backgroundColor: colors.warningBackground,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  avisTitol: { fontSize: 15, fontWeight: "800", color: colors.warningText },
  avisText: { fontSize: 14, lineHeight: 20, color: colors.warningText },
});
