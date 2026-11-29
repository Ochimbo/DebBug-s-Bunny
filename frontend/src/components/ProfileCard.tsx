import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Profile } from "../api/types";
import { MIN_TOUCH_TARGET, radius, spacing, tipus } from "../theme";
import { creaEstils } from "../tema";
import { estatAnim, parteixDescripcio, SATISFACCIO_INICIAL } from "../game/format";
import { Retrat } from "./Retrat";

interface Props {
  profile: Profile;
  /** Omple l'alçada disponible: a la graella d'ordinador, totes les targetes d'una fila fan igual. */
  omple?: boolean;
  /** Nom, edat i rol més grans (ordinador). */
  gran?: boolean;
  /** Satisfacció actual del perfil: es veu a la cara del retrat. Abans de jugar, la inicial. */
  satisfaccio?: number;
}

function Llista({ titol, items, ordenada }: { titol: string; items: string[]; ordenada?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{titol}</Text>
      {items.map((item, i) => (
        <Text key={`${i}:${item}`} style={styles.item}>
          {ordenada ? `${i + 1}.` : "•"} {item}
        </Text>
      ))}
    </View>
  );
}

/** Al veí creat, quants elements de cada llista es veuen a la fitxa; la resta va a «Més sobre…». */
const VISIBLES = 4;

export function ProfileCard({ profile, omple = false, gran = false, satisfaccio = SATISFACCIO_INICIAL }: Props) {
  const styles = useStyles();
  const personalitzat = profile.personalitzat;
  const [obert, setObert] = useState(false);
  // El veí creat té molta més informació: la fitxa en mostra el mateix que la dels altres veïns i la resta es desplega.
  const descripcio = personalitzat ? parteixDescripcio(profile.descripcio) : { visible: profile.descripcio, resta: "" };
  const necessitats = personalitzat ? profile.necessitats.slice(0, VISIBLES) : profile.necessitats;
  const molesties = personalitzat ? profile.molesties.slice(0, VISIBLES) : profile.molesties;
  const mesNecessitats = profile.necessitats.slice(necessitats.length);
  const mesMolesties = profile.molesties.slice(molesties.length);
  return (
    <View style={[styles.card, omple && styles.omple]}>
      <View style={styles.header}>
        <Retrat perfilId={profile.id} avatar={personalitzat?.seleccio.avatar} emoji={profile.emoji} mida={96} estat={estatAnim(satisfaccio)} />
        <View style={styles.qui}>
          <Text style={[styles.nom, gran && styles.nomGran]} accessibilityRole="header">
            {profile.nom} · {profile.edat}
          </Text>
          <Text style={[styles.rol, gran && styles.rolGran]}>{profile.rol}</Text>
        </View>
      </View>
      <Text style={styles.descripcio}>{descripcio.visible}</Text>
      <Llista titol="Necessita" items={necessitats} />
      <Llista titol="Li molesta" items={molesties} />
      <Text style={styles.horaris}>{profile.horaris}</Text>
      {personalitzat && (
        <>
          <Pressable
            onPress={() => setObert((o) => !o)}
            accessibilityRole="button"
            accessibilityState={{ expanded: obert }}
            accessibilityLabel={`Més sobre ${profile.nom}`}
            style={({ pressed }) => [styles.desplega, pressed && styles.premut]}
          >
            <Text style={styles.desplegaText}>Més sobre {profile.nom}</Text>
            <Text style={styles.desplegaText} accessibilityElementsHidden importantForAccessibility="no">
              {obert ? "▴" : "▾"}
            </Text>
          </Pressable>
          {obert && (
            <View style={styles.mes}>
              {descripcio.resta !== "" && <Text style={styles.descripcio}>{descripcio.resta}</Text>}
              {mesNecessitats.length > 0 && <Llista titol="També necessita" items={mesNecessitats} />}
              {mesMolesties.length > 0 && <Llista titol="També li molesta" items={mesMolesties} />}
              <Text style={styles.descripcio}>{personalitzat.detalls.personalitat}</Text>
              <Llista titol="Interessos" items={personalitzat.detalls.interessos} />
              <Llista titol="Prioritats" items={personalitzat.detalls.prioritats.map(({ motiu }) => motiu)} ordenada />
              <Text style={styles.descripcio}>{personalitzat.detalls.espaiPublic}</Text>
              <Llista titol="Interessos en tensió" items={personalitzat.detalls.conflictes} />
            </View>
          )}
        </>
      )}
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
  desplega: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.xs,
  },
  desplegaText: { ...tipus.etiquetaForta, color: colors.accent },
  premut: { opacity: 0.7 },
  mes: { gap: spacing.sm },
}));
