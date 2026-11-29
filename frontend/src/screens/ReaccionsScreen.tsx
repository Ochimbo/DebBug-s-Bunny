import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { DecisionResult, GameContent, Indicator, Scenario } from "../api/types";
import { BarraIndicadors } from "../components/BarraIndicadors";
import { Boto } from "../components/Boto";
import { BotoMenu } from "../components/Menu";
import { ReactionCard } from "../components/ReactionCard";
import { ResumPerfils } from "../components/ResumPerfils";
import { FALLBACK_REASONS } from "../game/format";
import { MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { MAX_AMPLADA_ORDINADOR, useDisseny } from "../disseny";

interface Props {
  content: GameContent;
  situacio: Scenario;
  resposta: string;
  resultat: DecisionResult;
  onSeguent: () => void;
  /** Text del botó final. Per defecte, el del mandat («Situació següent» o «Veure el camí de la partida»). */
  textBoto?: string;
}

/**
 * Plegable amb les regles de l'arbre que s'han activat i, si n'hi ha, la decisió antiga que ho ha portat.
 * Només surt si alguna cosa ha condicionat el resultat, i surt obert (es pot plegar).
 */
function PerQue({ resultat, indicadors }: { resultat: DecisionResult; indicadors: Indicator[] }) {
  const styles = useStyles();
  /** Nom de l'indicador tal com el veu la persona que juga («Vida social»), no l'id del codi. */
  const nomIndicador = (id: string) => indicadors.find((i) => i.id === id)?.nom ?? id;
  const [obert, setObert] = useState(true);
  const { regles, diferit } = resultat;
  if (regles.length === 0 && !diferit && !resultat.proposta) return null;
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
          {resultat.proposta &&
            Object.entries(resultat.proposta.justificacio).map(([indicador, frase]) => (
              <Text key={indicador} style={styles.perQueText}>
                • <Text style={styles.perQueNom}>{nomIndicador(indicador)}:</Text> {frase}
              </Text>
            ))}
        </View>
      )}
    </View>
  );
}

/** Proposta lliure: com l'ha entesa la IA i, si n'hi ha, els avisos (poc viable, sense efecte…). */
function AvisProposta({ resultat }: { resultat: DecisionResult }) {
  const styles = useStyles();
  const { proposta } = resultat;
  if (!proposta) return null;
  return (
    <>
      <Text style={styles.perQueText}>Com ho ha entès la IA: {proposta.interpretacio}</Text>
      {proposta.avisos.map((avis) => (
        <View key={avis} style={styles.avis} accessibilityRole="alert">
          <Text style={styles.avisText}>{avis}</Text>
        </View>
      ))}
    </>
  );
}

function AvisReserva({ resultat }: { resultat: DecisionResult }) {
  const styles = useStyles();
  if (resultat.source !== "reserva") return null;
  const motiu = resultat.motiuReserva ? FALLBACK_REASONS[resultat.motiuReserva] : "";
  return (
    <View style={styles.avis} accessibilityRole="alert">
      <Text style={styles.avisTitol}>Resposta de reserva</Text>
      <Text style={styles.avisText}>
        {motiu} La decisió compta amb els impactes previstos i les reaccions de reserva.
      </Text>
    </View>
  );
}

function AvisNoValida({ resultat }: { resultat: DecisionResult }) {
  const styles = useStyles();
  if (resultat.valida) return null;
  return (
    <View style={styles.avis} accessibilityRole="alert">
      <Text style={styles.avisTitol}>Aquesta proposta no compta</Text>
      <Text style={styles.avisText}>{resultat.interpretacio} Els números no canvien.</Text>
    </View>
  );
}

/** Què passa a la plaça després de la decisió: conseqüència, reaccions i indicadors. */
export function ReaccionsScreen({ content, situacio, resposta, resultat, onSeguent, textBoto }: Props) {
  const styles = useStyles();
  const { esAmple } = useDisseny();
  const esUltima = resultat.seguent === null;
  const perfils = new Map(content.perfils.map((p) => [p.id, p]));
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={[styles.contingut, esAmple && styles.contingutAmple]}>
        <View style={styles.capcalera}>
          <Text style={styles.marca}>La Plaça</Text>
          <View style={styles.capcaleraDreta}>
            <Text style={styles.capcaleraText}>Què ha canviat</Text>
            <BotoMenu />
          </View>
        </View>
        {/* Mateixa barra i mateix lloc que a la situació: ara anima el canvi de la decisió. */}
        <BarraIndicadors
          indicadors={content.indicadors}
          valors={resultat.indicadors.despres}
          convivencia={resultat.convivencia.despres.valor}
          abans={{ valors: resultat.indicadors.abans, convivencia: resultat.convivencia.abans.valor }}
        />
        {esAmple ? (
          // A l'ordinador: directament què en diuen, en targetes grans (3 i després 2) i igual d'altes.
          <View style={styles.columna}>
            <Text style={styles.seccio} accessibilityRole="header">
              Què en diuen
            </Text>
            <View style={styles.graella}>
              {resultat.reaccions.map((r) => (
                <View key={r.perfil} style={styles.cela}>
                  <ReactionCard reaccio={r} perfil={perfils.get(r.perfil)} omple gran />
                </View>
              ))}
            </View>
          </View>
        ) : (
          // Al mòbil, primera vista: com afecta cada persona. Els detalls, baixant.
          <ResumPerfils reaccions={resultat.reaccions} perfils={perfils} />
        )}

        <View style={styles.columna}>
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
          <AvisProposta resultat={resultat} />
          <PerQue resultat={resultat} indicadors={content.indicadors} />
        </View>

        {!esAmple && (
          <View style={styles.columna}>
            <Text style={styles.seccio} accessibilityRole="header">
              Què en diuen
            </Text>
            <View style={styles.llista}>
              {resultat.reaccions.map((r) => (
                <ReactionCard key={r.perfil} reaccio={r} perfil={perfils.get(r.perfil)} />
              ))}
            </View>
          </View>
        )}

        <View style={esAmple && styles.botoAmple}>
          <Boto
            label={textBoto ?? (esUltima ? "Veure el camí de la partida" : "Situació següent")}
            onPress={onSeguent}
          />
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
  // Graella de 3 columnes: les 5 reaccions queden 3 i després 2, centrades.
  graella: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginHorizontal: -spacing.xs },
  cela: { width: "33.33%", padding: spacing.xs },
  botoAmple: { alignSelf: "center", width: 420, maxWidth: "100%" },
  capcalera: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  capcaleraDreta: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  marca: { ...tipus.titol2, color: colors.text },
  capcaleraText: { ...tipus.petit, color: colors.textMuted },
  progres: { ...tipus.etiqueta, letterSpacing: 0.6, color: colors.accent },
  decisio: { ...tipus.cosCursiva, color: colors.textMuted },
  seccio: { ...tipus.titol2, color: colors.text, marginTop: spacing.sm },
  consequencia: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
  },
  consequenciaText: { ...tipus.cosGran, color: colors.text },
  llista: { gap: spacing.md },
  perQue: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  perQueBoto: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center", paddingHorizontal: spacing.md },
  perQueTitol: { ...tipus.cosNegreta, color: colors.accent },
  perQueCos: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.xs },
  perQueText: { ...tipus.petit, color: colors.text },
  /** Nom de l'indicador dins del text: mateixa família i mida, en negreta. */
  perQueNom: { ...tipus.petitNegreta, color: colors.text },
  avis: {
    backgroundColor: colors.warningBackground,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  avisTitol: { ...tipus.cosNegreta, color: colors.warningText },
  avisText: { ...tipus.petit, color: colors.warningText },
}));
