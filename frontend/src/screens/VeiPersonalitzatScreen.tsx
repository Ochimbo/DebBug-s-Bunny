import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { postVeiPersonalitzat } from "../api/client";
import type { CreacioVei, OpcioVei, SeleccioVei, VeiPersonalitzat } from "../api/types";
import { Boto } from "../components/Boto";
import { Retrat } from "../components/Retrat";
import { alternaNecessitat, alternaOpcio, LIMITS_TRIA, mouPrioritat, nomAleatori, nomValid, seleccioBuida } from "../game/veiPersonalitzat";
import { creaEstils, useTema } from "../tema";
import { MAX_CONTENT_WIDTH, MIN_TOUCH_TARGET, radius, spacing, tipus } from "../theme";

const PASSOS = ["Nom i edat", "Vida quotidiana", "Mobilitat", "Aficions", "Personalitat", "Prioritats", "Necessitats", "Avatar"] as const;
type Pas = (typeof PASSOS)[number];

interface TriaProps {
  titol?: string;
  opcions: readonly OpcioVei[];
  seleccio: string[];
  onTria: (id: string) => void;
  multiple?: boolean;
  limit?: number;
  avatar?: boolean;
  desactivat?: boolean;
}

function Tria({ titol, opcions, seleccio, onTria, multiple, limit, avatar, desactivat }: TriaProps) {
  const styles = useStyles();
  return (
    <View style={styles.grup}>
      {titol && <Text style={styles.etiqueta}>{titol}</Text>}
      <View style={styles.opcions}>
        {opcions.map(({ id, text }) => {
          const triat = seleccio.includes(id);
          const disabled = desactivat || (limit !== undefined && seleccio.length >= limit && !triat);
          return (
            <Pressable
              key={id}
              accessibilityRole={multiple ? "checkbox" : "radio"}
              accessibilityLabel={text}
              accessibilityState={{ checked: triat, disabled }}
              disabled={disabled}
              onPress={() => onTria(id)}
              style={({ pressed }) => [
                styles.opcio,
                avatar && styles.opcioAvatar,
                triat && styles.opcioTriada,
                (disabled || pressed) && styles.atenuat,
              ]}
            >
              {avatar && (
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <Retrat perfilId="personalitzat" avatar={id} mida={68} />
                </View>
              )}
              <Text style={[styles.opcioText, avatar && styles.avatarText]}>{text}{triat ? "  ✓" : ""}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function OrdrePrioritats({ tria, opcions, onCanvi }: {
  tria: string[];
  opcions: readonly OpcioVei[];
  onCanvi: (tria: string[]) => void;
}) {
  const styles = useStyles();
  if (tria.length === 0) return null;
  return (
    <View style={styles.ordre}>
      {tria.map((id, i) => {
        const text = opcions.find((o) => o.id === id)?.text ?? id;
        return (
          <View key={id} style={styles.prioritat}>
            <Text style={styles.prioritatText}>{i + 1}. {text}</Text>
            {([-1, 1] as const).map((pas) => {
              const disabled = i + pas < 0 || i + pas >= tria.length;
              return (
                <Pressable
                  key={pas}
                  accessibilityRole="button"
                  accessibilityLabel={`${pas === -1 ? "Apuja" : "Baixa"} ${text}`}
                  accessibilityState={{ disabled }}
                  disabled={disabled}
                  onPress={() => onCanvi(mouPrioritat(tria, i, pas))}
                  style={[styles.fletxa, disabled && styles.atenuat]}
                >
                  <Text style={styles.fletxaText}>{pas === -1 ? "↑" : "↓"}</Text>
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

function errorDelPas(pas: Pas, tria: SeleccioVei, maxNom: number): string | undefined {
  switch (pas) {
    case "Nom i edat":
      if (!nomValid(tria.nom, maxNom)) return "Escriu un nom amb lletres o genera'n un a l'atzar.";
      if (!tria.edat) return "Tria una franja d'edat.";
      return;
    case "Vida quotidiana":
      if (!tria.ocupacio || !tria.familia) return "Tria l'ocupació i la situació familiar.";
      return;
    case "Mobilitat":
      if (tria.mobilitat.length === 0) return "Tria com es desplaça habitualment.";
      return;
    case "Prioritats":
      if (tria.prioritats.length !== LIMITS_TRIA.prioritats) return "Tria tres prioritats i posa-les per ordre.";
      return;
    case "Avatar":
      if (!tria.avatar) return "Tria un avatar.";
      return;
  }
}

interface Props {
  config: CreacioVei;
  vei?: VeiPersonalitzat;
  onDesa: (vei: VeiPersonalitzat) => Promise<void>;
  onTanca: () => void;
}

export function VeiPersonalitzatScreen({ config, vei, onDesa, onTanca }: Props) {
  const styles = useStyles();
  const { colors } = useTema();
  const [index, setIndex] = useState(0);
  const [tria, setTria] = useState(vei?.personalitzat.seleccio ?? seleccioBuida);
  const [error, setError] = useState<string>();
  const [desant, setDesant] = useState(false);
  const pendent = useRef(false);
  const { opcions, maxNom } = config;
  const pas = PASSOS[index]!;
  const ultim = index === PASSOS.length - 1;

  function canvia<K extends keyof SeleccioVei>(camp: K, valor: SeleccioVei[K]) {
    setTria((actual) => ({ ...actual, [camp]: valor }));
    setError(undefined);
  }

  async function continua() {
    if (pendent.current) return;
    const validacio = errorDelPas(pas, tria, maxNom);
    if (validacio) {
      setError(validacio);
      return;
    }
    if (!ultim) {
      setIndex(index + 1);
      return;
    }
    pendent.current = true;
    setDesant(true);
    setError(undefined);
    try {
      await onDesa(await postVeiPersonalitzat(tria));
    } catch (error) {
      setError(error instanceof Error ? error.message : "No s'ha pogut desar el veí.");
    } finally {
      pendent.current = false;
      setDesant(false);
    }
  }

  function triaUnica(camp: "edat" | "ocupacio" | "familia" | "entorn", titol?: string) {
    const valor = tria[camp];
    return (
      <Tria
        titol={titol}
        opcions={opcions[camp]}
        seleccio={valor ? [valor] : []}
        onTria={(id) => canvia(camp, camp === "entorn" && valor === id ? undefined : id)}
        multiple={camp === "entorn"}
      />
    );
  }

  function triaMultiple(camp: "mobilitat" | "aficions" | "personalitat" | "prioritats" | "necessitats", limit?: number) {
    return (
      <Tria
        opcions={opcions[camp]}
        seleccio={tria[camp]}
        onTria={(id) => canvia(camp, camp === "necessitats"
          ? alternaNecessitat(tria[camp], id)
          : alternaOpcio(tria[camp], id, limit))}
        limit={limit}
        multiple
      />
    );
  }

  function contingut() {
    switch (pas) {
      case "Nom i edat":
        return (
          <>
            <View style={styles.grup}>
              <Text style={styles.etiqueta}>Nom del personatge</Text>
              <TextInput
                style={styles.input}
                accessibilityLabel="Nom del personatge"
                value={tria.nom}
                onChangeText={(nom) => canvia("nom", nom)}
                maxLength={maxNom}
                autoCapitalize="words"
                autoCorrect={false}
              />
              <Boto variant="secundari" label="Genera un nom aleatori" onPress={() => canvia("nom", nomAleatori(tria.nom))} />
            </View>
            {triaUnica("edat", "Franja d'edat")}
          </>
        );
      case "Vida quotidiana":
        return (
          <>
            {triaUnica("ocupacio", "Ocupació i situació personal")}
            {triaUnica("familia", "Situació familiar")}
            {triaUnica("entorn", "On viu? (opcional)")}
          </>
        );
      case "Mobilitat":
        return (
          <>
            <Text style={styles.ajuda}>Pots triar més d'una manera de desplaçar-se.</Text>
            {triaMultiple("mobilitat")}
          </>
        );
      case "Aficions":
      case "Personalitat": {
        const camp = pas === "Aficions" ? "aficions" : "personalitat";
        return (
          <>
            <Text style={styles.ajuda}>Pots triar fins a {LIMITS_TRIA[camp]} opcions.</Text>
            {triaMultiple(camp, LIMITS_TRIA[camp])}
          </>
        );
      }
      case "Prioritats":
        return (
          <>
            <Text style={styles.ajuda}>Tria'n tres i ordena-les de més a menys important.</Text>
            <OrdrePrioritats tria={tria.prioritats} opcions={opcions.prioritats} onCanvi={(ids) => canvia("prioritats", ids)} />
            {triaMultiple("prioritats", LIMITS_TRIA.prioritats)}
          </>
        );
      case "Necessitats":
        return (
          <>
            <Text style={styles.ajuda}>Tria les que corresponguin o continua.</Text>
            {triaMultiple("necessitats")}
          </>
        );
      case "Avatar":
        return (
          <Tria
            opcions={opcions.avatar}
            seleccio={tria.avatar ? [tria.avatar] : []}
            onTria={(id) => canvia("avatar", id)}
            avatar
            desactivat={desant}
          />
        );
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.amplada}>
        <View style={styles.capcalera}>
          <Text style={styles.titol} accessibilityRole="header">{vei ? "Edita el teu veí" : "Crea el teu veí"}</Text>
          <Boto variant="secundari" label="Cancel·la" onPress={onTanca} disabled={desant} />
        </View>
        <ScrollView key={pas} contentContainerStyle={styles.cos} keyboardShouldPersistTaps="handled">
          <Text style={styles.progres}>Pas {index + 1} de {PASSOS.length}</Text>
          <Text style={styles.pas} accessibilityRole="header">{pas}</Text>
          {contingut()}
        </ScrollView>
        <View style={styles.peu}>
          {ultim && !config.disponible && !error && !desant && (
            <Text style={styles.ajuda}>La creació del veí necessita la IA.</Text>
          )}
          {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
          {desant && (
            <View style={styles.estat} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.ajuda}>Preparant la fitxa del veí…</Text>
            </View>
          )}
          <View style={styles.accions}>
            {index > 0 && <Boto variant="secundari" label="Enrere" disabled={desant} onPress={() => {
              setError(undefined);
              setIndex(index - 1);
            }} />}
            <View style={styles.continua}>
              <Boto label={ultim ? "Genera i desa el veí" : "Continua"} disabled={desant} onPress={continua} />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const useStyles = creaEstils((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  amplada: { flex: 1, width: "100%", maxWidth: MAX_CONTENT_WIDTH, alignSelf: "center" },
  capcalera: {
    flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm, justifyContent: "space-between",
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderColor: colors.border,
  },
  titol: { ...tipus.titol2, color: colors.text, flexShrink: 1 },
  cos: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.lg },
  progres: { ...tipus.etiquetaForta, color: colors.accent },
  pas: { ...tipus.titol1, color: colors.text },
  grup: { gap: spacing.sm },
  etiqueta: { ...tipus.cosNegreta, color: colors.text },
  ajuda: { ...tipus.cos, color: colors.textMuted },
  input: {
    ...tipus.cos, color: colors.text, backgroundColor: colors.card,
    minHeight: MIN_TOUCH_TARGET, borderWidth: 2, borderColor: colors.ink,
    borderRadius: radius.md, paddingHorizontal: spacing.md,
  },
  opcions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  opcio: {
    flexBasis: "44%", flexGrow: 1, justifyContent: "center", minHeight: MIN_TOUCH_TARGET,
    borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card, borderRadius: radius.md,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
  },
  opcioAvatar: { flexBasis: "28%", minWidth: 86, alignItems: "center", gap: spacing.xs, paddingVertical: spacing.sm },
  opcioTriada: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  opcioText: { ...tipus.cosNegreta, color: colors.text },
  avatarText: { textAlign: "center" },
  atenuat: { opacity: 0.45 },
  ordre: { borderRadius: radius.md, backgroundColor: colors.track, padding: spacing.xs },
  prioritat: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingStart: spacing.sm },
  prioritatText: { ...tipus.cosNegreta, color: colors.text, flex: 1 },
  fletxa: { minWidth: MIN_TOUCH_TARGET, minHeight: MIN_TOUCH_TARGET, alignItems: "center", justifyContent: "center" },
  fletxaText: { ...tipus.cosNegreta, color: colors.accent },
  peu: { borderTopWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.sm },
  estat: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  error: { ...tipus.cosNegreta, color: colors.error },
  accions: { flexDirection: "row", gap: spacing.sm },
  continua: { flex: 1 },
}));
