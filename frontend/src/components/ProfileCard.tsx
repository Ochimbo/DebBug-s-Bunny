import { Text, View } from "react-native";
import type { Profile } from "../api/types";
import { radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { Retrat } from "./Retrat";

interface Props {
  profile: Profile;
}

function Llista({ titol, items }: { titol: string; items: string[] }) {
  const styles = useStyles();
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
  const styles = useStyles();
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

const useStyles = creaEstils((colors) => ({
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
  nom: { ...tipus.titol2, color: colors.text },
  rol: { ...tipus.cos, color: colors.textMuted },
  descripcio: { ...tipus.cos, color: colors.text },
  section: { gap: 2 },
  sectionTitle: { ...tipus.etiquetaForta, color: colors.accent },
  item: { ...tipus.petit, color: colors.textMuted },
  horaris: { ...tipus.petitCursiva, color: colors.textMuted },
}));
