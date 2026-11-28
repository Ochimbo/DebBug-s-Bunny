import {
  AlegreyaSans_400Regular,
  AlegreyaSans_400Regular_Italic,
  AlegreyaSans_500Medium,
  AlegreyaSans_700Bold,
} from "@expo-google-fonts/alegreya-sans";
import { AlegreyaSC_500Medium, AlegreyaSC_700Bold } from "@expo-google-fonts/alegreya-sc";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Carregant, ErrorView } from "./src/components/StatusView";
import { useGameContent } from "./src/game/useGameContent";
import { IniciScreen } from "./src/screens/IniciScreen";
import { Joc } from "./src/screens/Joc";
import { ProveidorTema, useTema } from "./src/tema";

function Arrel({ contingut }: { contingut: ReturnType<typeof useGameContent> }) {
  const { state, reload } = contingut;
  if (state.status === "loading") return <Carregant missatge="Obrint la plaça…" />;
  if (state.status === "error") {
    return <ErrorView titol="No s'ha pogut carregar el joc" missatge={state.message} onRetry={reload} />;
  }
  return <Joc content={state.content} />;
}

/** La barra d'estat del mòbil, amb el text fosc de dia i clar de nit. */
function BarraEstat() {
  const { esFosc } = useTema();
  return <StatusBar style={esFosc ? "light" : "dark"} />;
}

export default function App() {
  // El contingut es carrega mentre es veu la portada i la intro.
  const contingut = useGameContent();
  const [introFeta, setIntroFeta] = useState(false);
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
    <ProveidorTema>
      <SafeAreaProvider>
        {introFeta ? <Arrel contingut={contingut} /> : <IniciScreen onAcabar={() => setIntroFeta(true)} />}
        <BarraEstat />
      </SafeAreaProvider>
    </ProveidorTema>
  );
}
