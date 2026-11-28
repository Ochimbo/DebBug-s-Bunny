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
  return (
    <SafeAreaProvider>
      <Arrel />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
