import { StyleSheet, Text, View } from "react-native";
import type { Profile } from "../api/types";
import { colors, fonts, radius, spacing } from "../theme";
import { Retrat } from "./Retrat";

interface Props {
  profile: Profile;
}

function Llista({ titol, items }: { titol: string; items: string[] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{titol}</Text>
      {items.map((item) => (
        <Text key={item} style={styles.item}>
          • {item}
        </Text>
      ))}
    </View>
  );
}

export function ProfileCard({ profile }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Retrat perfilId={profile.id} emoji={profile.emoji} mida={96} />
        <View style={styles.qui}>
          <Text style={styles.nom} accessibilityRole="header">
            {profile.nom} · {profile.edat}
          </Text>
          <Text style={styles.rol}>{profile.rol}</Text>
        </View>
      </View>
      <Text style={styles.descripcio}>{profile.descripcio}</Text>
      <Llista titol="Necessita" items={profile.necessitats} />
      <Llista titol="Li molesta" items={profile.molesties} />
      <Text style={styles.horaris}>{profile.horaris}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: "row", alignItems: "flex-end", gap: spacing.md },
  qui: { flexShrink: 1, gap: 2, paddingBottom: spacing.xs },
  nom: { fontFamily: fonts.titol, fontSize: 24, color: colors.text },
  rol: { fontFamily: fonts.text, fontSize: 16, color: colors.textMuted },
  descripcio: { fontFamily: fonts.text, fontSize: 16, lineHeight: 22, color: colors.text },
  section: { gap: 2 },
  sectionTitle: { fontFamily: fonts.titol, fontSize: 15, color: colors.accent },
  item: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  horaris: { fontFamily: fonts.textCursiva, fontSize: 15, lineHeight: 21, color: colors.textMuted },
});
