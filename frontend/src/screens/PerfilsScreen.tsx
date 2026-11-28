import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Profile } from "../api/types";
import { Boto } from "../components/Boto";
import { Horitzo } from "../components/Horitzo";
import { ProfileCard } from "../components/ProfileCard";
import { colors, fonts, MAX_CONTENT_WIDTH, spacing } from "../theme";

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
            <Horitzo />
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
  titol: { fontFamily: fonts.titol, fontSize: 38, color: colors.text },
  subtitol: { fontFamily: fonts.text, fontSize: 18, lineHeight: 24, color: colors.textMuted },
  peu: { marginTop: spacing.lg, gap: spacing.md },
});
