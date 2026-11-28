import { Modal, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Rect } from "react-native-svg";
import type { InvalidacioApi } from "../api/types";
import { MAX_CONTENT_WIDTH, radius, spacing, tipus } from "../theme";
import { creaEstils, useTema } from "../tema";
import { Boto } from "./Boto";

/** Cercle d'alerta amb un signe d'exclamació. */
function IconaAlerta() {
  const { colors } = useTema();
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44" accessible={false}>
      <Circle cx={22} cy={22} r={21} fill={colors.alerta} />
      <Rect x={19.5} y={10} width={5} height={16} rx={2.5} fill={colors.card} />
      <Circle cx={22} cy={32} r={3} fill={colors.card} />
    </Svg>
  );
}

/**
 * Avís quan la proposta lliure no compta. Té la forma dels panells de l'app (com el menú): puja des de
 * baix sobre un vel fosc. El Modal atrapa el focus a la web i es tanca amb Escape (`onRequestClose`);
 * al mòbil, el contingut s'anuncia com a alerta.
 */
export function ModalInvalidacio({ invalidacio, onTanca }: { invalidacio?: InvalidacioApi; onTanca: () => void }) {
  const styles = useStyles();
  return (
    <Modal visible={invalidacio !== undefined} transparent animationType="slide" onRequestClose={onTanca}>
      <View style={styles.fons}>
        <SafeAreaView edges={["bottom"]} style={styles.panell} accessibilityViewIsModal accessibilityRole="alert">
          {invalidacio && (
            <>
              <View style={styles.agafador} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
              <View style={styles.capcalera}>
                <IconaAlerta />
                <Text style={styles.titol} accessibilityRole="header">
                  {invalidacio.titol}
                </Text>
              </View>
              <Text style={styles.text}>{invalidacio.motiu}</Text>
              {invalidacio.recordatori && <Text style={styles.recordatori}>{invalidacio.recordatori}</Text>}
              {invalidacio.pista && !invalidacio.bloquejada && (
                <View style={styles.pista}>
                  <Text style={styles.pistaEtiqueta}>Pista</Text>
                  <Text style={styles.pistaText}>{invalidacio.pista}</Text>
                </View>
              )}
              <Text style={[styles.intents, invalidacio.bloquejada && styles.intentsBloquejada]}>
                {invalidacio.bloquejada
                  ? "En aquesta situació, tria una de les opcions."
                  : `Et ${invalidacio.intentsRestants === 1 ? "queda" : "queden"} ${invalidacio.intentsRestants} ${
                      invalidacio.intentsRestants === 1 ? "intent" : "intents"
                    }.`}
              </Text>
              <Boto label="D'acord" onPress={onTanca} accessibilityHint="Tanca l'avís i torna a la pregunta" />
            </>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const useStyles = creaEstils((colors) => ({
  fons: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.velo },
  panell: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: "center",
  },
  agafador: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border },
  capcalera: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  titol: { ...tipus.titol2, color: colors.text, flex: 1 },
  text: { ...tipus.cosGran, color: colors.text },
  recordatori: { ...tipus.cosCursiva, color: colors.textMuted },
  pista: { backgroundColor: colors.track, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  pistaEtiqueta: { ...tipus.etiqueta, color: colors.accent },
  pistaText: { ...tipus.cos, color: colors.text },
  intents: { ...tipus.petitNegreta, color: colors.textMuted },
  intentsBloquejada: { color: colors.alerta },
}));
