import { FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Profile } from "../api/types";
import { Boto } from "../components/Boto";
import { BotoMenu } from "../components/Menu";
import { Horitzo } from "../components/Horitzo";
import { ProfileCard } from "../components/ProfileCard";
import { MAX_CONTENT_WIDTH, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";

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
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <FlatList
        data={perfils}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProfileCard profile={item} />}
        ListHeaderComponent={Capcalera}
        ItemSeparatorComponent={Separador}
        ListFooterComponent={
          <View style={styles.peu}>
            <Boto label="Comença a decidir" onPress={onComencar} />
            <Horitzo />
          </View>
        }
        contentContainerStyle={styles.llista}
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
  separador: { height: spacing.md },
  filaTitol: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  capcalera: { marginBottom: spacing.md, gap: spacing.xs },
  titol: { ...tipus.display, color: colors.text },
  subtitol: { ...tipus.cosGran, color: colors.textMuted },
  peu: { marginTop: spacing.lg, gap: spacing.md },
}));
