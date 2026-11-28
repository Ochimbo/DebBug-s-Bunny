import { Text, View } from "react-native";
import type { Profile } from "../api/types";
import { radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { Retrat } from "./Retrat";

interface Props {
  profile: Profile;
  /** Omple l'alçada disponible: a la graella d'ordinador, totes les targetes d'una fila fan igual. */
  omple?: boolean;
  /** Nom, edat i rol més grans (ordinador). */
  gran?: boolean;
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

export function ProfileCard({ profile, omple = false, gran = false }: Props) {
  const styles = useStyles();
  return (
    <View style={[styles.card, omple && styles.omple]}>
      <View style={styles.header}>
        <Retrat perfilId={profile.id} emoji={profile.emoji} mida={96} />
        <View style={styles.qui}>
          <Text style={[styles.nom, gran && styles.nomGran]} accessibilityRole="header">
            {profile.nom} · {profile.edat}
          </Text>
          <Text style={[styles.rol, gran && styles.rolGran]}>{profile.rol}</Text>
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
  omple: { flex: 1 },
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
  nomGran: { ...tipus.display },
  rolGran: { ...tipus.cosMoltGran },
  descripcio: { ...tipus.cos, color: colors.text },
  section: { gap: 2 },
  sectionTitle: { ...tipus.etiquetaForta, color: colors.accent },
  item: { ...tipus.petit, color: colors.textMuted },
  horaris: { ...tipus.petitCursiva, color: colors.textMuted },
}));
