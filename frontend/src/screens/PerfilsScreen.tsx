import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Profile, VeiPersonalitzat } from "../api/types";
import { Boto } from "../components/Boto";
import { BotoMenu } from "../components/Menu";
import { Horitzo } from "../components/Horitzo";
import { ProfileCard } from "../components/ProfileCard";
import { MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { MAX_AMPLADA_ORDINADOR, useDisseny } from "../disseny";

interface Props {
  perfils: Profile[];
  onComencar: () => void;
  /** «💡 Prova la teva idea». Sense aquesta funció (interruptor apagat), el botó no surt. */
  onProvaIdea?: () => void;
  gestioVei?: {
    desat?: VeiPersonalitzat;
    inclos: boolean;
    carregant: boolean;
    error?: string;
    onObre: () => void;
    onCanviaInclos: () => void;
    onElimina: () => Promise<void>;
  };
}

function Capcalera() {
  const styles = useStyles();
  return (
    <View style={styles.capcalera}>
      <View style={styles.filaTitol}>
        <Text style={styles.titol} accessibilityRole="header">
          La Plaça
        </Text>
        <BotoMenu />
      </View>
      <Text style={styles.subtitol}>Qui comparteix la plaça? Cada decisió els afecta diferent.</Text>
    </View>
  );
}

function Separador() {
  const styles = useStyles();
  return <View style={styles.separador} />;
}

/** Presentació dels perfils abans de començar a decidir. */
export function PerfilsScreen({ perfils, gestioVei, onComencar, onProvaIdea }: Props) {
  const styles = useStyles();
  const { esAmple, amplada } = useDisseny();
  // Al mòbil, una columna; a l'ordinador, 2 columnes (o 3 si la pantalla és molt ampla).
  const columnes = !esAmple ? 1 : amplada >= 1300 ? 3 : 2;
  const [confirmant, setConfirmant] = useState(false);
  const [eliminant, setEliminant] = useState(false);
  const [errorEliminant, setErrorEliminant] = useState<string>();
  const desat = gestioVei?.desat;

  async function elimina() {
    if (!gestioVei || eliminant) return;
    setEliminant(true);
    setErrorEliminant(undefined);
    try {
      await gestioVei.onElimina();
      setConfirmant(false);
    } catch (error) {
      setErrorEliminant(error instanceof Error ? error.message : "No s'ha pogut eliminar el veí.");
    } finally {
      setEliminant(false);
    }
  }

  const gestio = gestioVei && (
    <View style={styles.gestio}>
      {gestioVei.carregant ? (
        <Text style={styles.ajuda} accessibilityLiveRegion="polite">Recuperant el veí desat…</Text>
      ) : desat ? (
        <>
          <Text style={styles.gestioTitol} accessibilityRole="header">El teu veí · {desat.nom}</Text>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: gestioVei.inclos, disabled: eliminant }}
            accessibilityLabel="Inclou el teu veí en aquesta partida"
            onPress={gestioVei.onCanviaInclos}
            disabled={eliminant}
            style={styles.inclou}
          >
            <Text style={styles.marca}>{gestioVei.inclos ? "✓" : "○"}</Text>
            <Text style={styles.inclouText}>Inclou el teu veí en aquesta partida</Text>
          </Pressable>
          {confirmant ? (
            <>
              <Text style={styles.ajuda}>Vols eliminar la fitxa de {desat.nom} d'aquest dispositiu?</Text>
              {errorEliminant && <Text style={styles.error} accessibilityRole="alert">{errorEliminant}</Text>}
              <View style={styles.accions}>
                <Boto variant="secundari" label="Cancel·la" onPress={() => setConfirmant(false)} disabled={eliminant} />
                <Boto label={eliminant ? "Eliminant…" : "Confirma l'eliminació"} onPress={elimina} disabled={eliminant} />
              </View>
            </>
          ) : (
            <View style={styles.accions}>
              <Boto variant="secundari" label="Edita el veí" onPress={gestioVei.onObre} />
              <Boto variant="secundari" label="Elimina el veí" onPress={() => {
                setErrorEliminant(undefined);
                setConfirmant(true);
              }} />
            </View>
          )}
        </>
      ) : (
        <Boto label="Crea el teu veí" variant="secundari" onPress={gestioVei.onObre} />
      )}
      {gestioVei.error && <Text style={styles.error} accessibilityRole="alert">{gestioVei.error}</Text>}
    </View>
  );
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <FlatList
        // FlatList no permet canviar el nombre de columnes en calent: la clau la torna a crear.
        key={`columnes-${columnes}`}
        numColumns={columnes}
        columnWrapperStyle={columnes > 1 ? styles.fila : undefined}
        data={desat ? [desat, ...perfils] : perfils}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <View style={columnes > 1 ? styles.cela : undefined}>
            <ProfileCard profile={item} omple={columnes > 1} gran={esAmple} />
          </View>
        )}
        ListHeaderComponent={
          <>
            <Capcalera />
            {gestio}
          </>
        }
        ItemSeparatorComponent={Separador}
        ListFooterComponent={
          <View style={styles.peu}>
            {/* Amb el simulador, els dos botons en una fila: la idea a l'esquerra, començar a la dreta. */}
            <View style={onProvaIdea ? [styles.botons, esAmple && styles.botonsAmple] : esAmple && styles.botoAmple}>
              {onProvaIdea && (
                <View style={styles.botoFila}>
                  <Boto
                    variant="secundari"
                    label="Proposa la teva solució"
                    onPress={onProvaIdea}
                    accessibilityHint="Obre el laboratori d'idees: un problema, una solució i com afecta la gent"
                  />
                </View>
              )}
              <View style={onProvaIdea && styles.botoFila}>
                <Boto
                  label="Comença a decidir"
                  onPress={onComencar}
                  disabled={gestioVei?.carregant || eliminant}
                />
              </View>
            </View>
            <Horitzo />
          </View>
        }
        contentContainerStyle={[styles.llista, esAmple && styles.llistaAmple]}
      />
    </SafeAreaView>
  );
}

const useStyles = creaEstils((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  llista: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  llistaAmple: { maxWidth: MAX_AMPLADA_ORDINADOR, padding: spacing.lg },
  fila: { gap: spacing.md },
  cela: { flex: 1 },
  botoAmple: { alignSelf: "center", width: 420, maxWidth: "100%" },
  // Dos botons de la mateixa amplada; al mòbil, el text pot passar a dues línies.
  botons: { flexDirection: "row", alignItems: "stretch", gap: spacing.sm },
  botonsAmple: { alignSelf: "center", width: 640, maxWidth: "100%" },
  botoFila: { flex: 1 },
  separador: { height: spacing.md },
  filaTitol: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  capcalera: { marginBottom: spacing.md, gap: spacing.xs },
  titol: { ...tipus.display, color: colors.text },
  subtitol: { ...tipus.cosGran, color: colors.textMuted },
  gestio: { marginBottom: spacing.md, gap: spacing.xs },
  gestioTitol: { ...tipus.titol3, color: colors.text },
  inclou: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: MIN_TOUCH_TARGET },
  inclouText: { ...tipus.cosNegreta, color: colors.text, flexShrink: 1 },
  marca: {
    ...tipus.cosNegreta, color: colors.accent, minWidth: 28, textAlign: "center",
    borderRadius: radius.sm, borderWidth: 1, borderColor: colors.accent,
  },
  accions: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  ajuda: { ...tipus.petit, color: colors.textMuted },
  error: { ...tipus.cos, color: colors.error },
  peu: { marginTop: spacing.lg, gap: spacing.md },
}));
