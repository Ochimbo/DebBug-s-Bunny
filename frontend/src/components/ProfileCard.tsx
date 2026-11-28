import { StyleSheet, Text, View } from "react-native";
import type { Profile } from "../api/types";
import { colors, radius, spacing } from "../theme";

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
        <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
          {profile.emoji}
        </Text>
        <Text style={styles.nom} accessibilityRole="header">
          {profile.nom}
        </Text>
      </View>
      <Text style={styles.descripcio}>{profile.descripcio}</Text>
      <Llista titol="Necessita" items={profile.necessitats} />
      <Llista titol="Li molesta" items={profile.molesties} />
      <Text style={styles.horaris}>🕒 {profile.horaris}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  emoji: { fontSize: 32 },
  nom: { fontSize: 20, fontWeight: "700", color: colors.text, flexShrink: 1 },
  descripcio: { fontSize: 15, lineHeight: 21, color: colors.text },
  section: { gap: 2 },
  sectionTitle: { fontSize: 13, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  item: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  horaris: { fontSize: 14, lineHeight: 20, color: colors.textMuted, fontStyle: "italic" },
});
