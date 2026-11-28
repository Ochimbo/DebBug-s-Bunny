import { Modal, StyleSheet, Text, View } from "react-native";
import type { InvalidacioApi } from "../api/types";
import { colors, fonts, radius, spacing } from "../theme";
import { Boto } from "./Boto";

/**
 * Pop-up quan la proposta lliure no compta. El Modal de React Native atrapa el focus a la web i es
 * tanca amb Escape (`onRequestClose`); al mòbil, el contingut s'anuncia com a alerta modal.
 */
export function ModalInvalidacio({ invalidacio, onTanca }: { invalidacio?: InvalidacioApi; onTanca: () => void }) {
  return (
    <Modal visible={invalidacio !== undefined} transparent animationType="fade" onRequestClose={onTanca}>
      <View style={styles.fons}>
        <View style={styles.caixa} accessibilityViewIsModal accessibilityRole="alert">
          {invalidacio && (
            <>
              <Text style={styles.titol} accessibilityRole="header">
                {invalidacio.titol}
              </Text>
              <Text style={styles.text}>{invalidacio.motiu}</Text>
              {invalidacio.recordatori && <Text style={styles.recordatori}>{invalidacio.recordatori}</Text>}
              {invalidacio.pista && !invalidacio.bloquejada && <Text style={styles.pista}>{invalidacio.pista}</Text>}
              <Text style={styles.pista}>
                {invalidacio.bloquejada
                  ? "En aquesta situació, tria una de les opcions."
                  : `Et queden ${invalidacio.intentsRestants} ${invalidacio.intentsRestants === 1 ? "intent" : "intents"}.`}
              </Text>
              <Boto label="D'acord" onPress={onTanca} accessibilityHint="Tanca l'avís i torna a la pregunta" />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fons: {
    flex: 1,
    backgroundColor: "rgba(43, 36, 32, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  caixa: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.lg,
    gap: spacing.md,
    maxWidth: 480,
    width: "100%",
  },
  titol: { fontFamily: fonts.titol, fontSize: 22, color: colors.error },
  text: { fontFamily: fonts.text, fontSize: 17, lineHeight: 24, color: colors.text },
  recordatori: { fontFamily: fonts.textCursiva, fontSize: 16, lineHeight: 22, color: colors.accent },
  pista: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21, color: colors.textMuted },
});
