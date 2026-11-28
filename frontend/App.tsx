import {
  AlegreyaSans_400Regular,
  AlegreyaSans_400Regular_Italic,
  AlegreyaSans_500Medium,
  AlegreyaSans_700Bold,
} from "@expo-google-fonts/alegreya-sans";
import { AlegreyaSC_500Medium, AlegreyaSC_700Bold } from "@expo-google-fonts/alegreya-sc";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Carregant, ErrorView } from "./src/components/StatusView";
import { useGameContent } from "./src/game/useGameContent";
import { Joc } from "./src/screens/Joc";

function Arrel() {
  const { state, reload } = useGameContent();
  if (state.status === "loading") return <Carregant missatge="Obrint la plaça…" />;
  if (state.status === "error") {
    return <ErrorView titol="No s'ha pogut carregar el joc" missatge={state.message} onRetry={reload} />;
  }
  return <Joc content={state.content} />;
}

export default function App() {
  // Si les fonts no carreguen (p. ex. sense xarxa a Expo Go), l'app segueix amb la font del sistema.
  const [fontsCarregades, errorFonts] = useFonts({
    AlegreyaSC_500Medium,
    AlegreyaSC_700Bold,
    AlegreyaSans_400Regular,
    AlegreyaSans_400Regular_Italic,
    AlegreyaSans_500Medium,
    AlegreyaSans_700Bold,
  });
  if (!fontsCarregades && !errorFonts) return null;

  return (
    <SafeAreaProvider>
      <Arrel />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
