import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Profile } from "../api/types";
import { Boto } from "../components/Boto";
import { ProfileCard } from "../components/ProfileCard";
import { colors, MAX_CONTENT_WIDTH, spacing } from "../theme";

interface Props {
  perfils: Profile[];
  onComencar: () => void;
}

function Capcalera() {
  return (
    <View style={styles.capcalera}>
      <Text style={styles.titol} accessibilityRole="header">
        La Plaça
      </Text>
      <Text style={styles.subtitol}>Qui comparteix la plaça? Cada decisió els afecta diferent.</Text>
    </View>
  );
}

function Separador() {
  return <View style={styles.separador} />;
}

/** Presentació dels perfils abans de començar a decidir. */
export function PerfilsScreen({ perfils, onComencar }: Props) {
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
          </View>
        }
        contentContainerStyle={styles.llista}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  llista: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
    maxWidth: MAX_CONTENT_WIDTH,
    width: "100%",
    alignSelf: "center",
  },
  separador: { height: spacing.md },
  capcalera: { marginBottom: spacing.md, gap: spacing.xs },
  titol: { fontSize: 32, fontWeight: "800", color: colors.text },
  subtitol: { fontSize: 16, lineHeight: 22, color: colors.textMuted },
  peu: { marginTop: spacing.lg },
});
