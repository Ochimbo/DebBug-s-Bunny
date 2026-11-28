import { FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Profile } from "../api/types";
import { Boto } from "../components/Boto";
import { BotoMenu } from "../components/Menu";
import { Horitzo } from "../components/Horitzo";
import { ProfileCard } from "../components/ProfileCard";
import { MAX_CONTENT_WIDTH, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { MAX_AMPLADA_ORDINADOR, useDisseny } from "../disseny";

interface Props {
  perfils: Profile[];
  onComencar: () => void;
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
export function PerfilsScreen({ perfils, onComencar }: Props) {
  const styles = useStyles();
  const { esAmple, amplada } = useDisseny();
  // Al mòbil, una columna; a l'ordinador, 2 columnes (o 3 si la pantalla és molt ampla).
  const columnes = !esAmple ? 1 : amplada >= 1300 ? 3 : 2;
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <FlatList
        // FlatList no permet canviar el nombre de columnes en calent: la clau la torna a crear.
        key={`columnes-${columnes}`}
        numColumns={columnes}
        columnWrapperStyle={columnes > 1 ? styles.fila : undefined}
        data={perfils}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <View style={columnes > 1 ? styles.cela : undefined}>
            <ProfileCard profile={item} omple={columnes > 1} gran={esAmple} />
          </View>
        )}
        ListHeaderComponent={Capcalera}
        ItemSeparatorComponent={Separador}
        ListFooterComponent={
          <View style={styles.peu}>
            <View style={esAmple && styles.botoAmple}>
              <Boto label="Comença a decidir" onPress={onComencar} />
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
  separador: { height: spacing.md },
  filaTitol: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  capcalera: { marginBottom: spacing.md, gap: spacing.xs },
  titol: { ...tipus.display, color: colors.text },
  subtitol: { ...tipus.cosGran, color: colors.textMuted },
  peu: { marginTop: spacing.lg, gap: spacing.md },
}));
