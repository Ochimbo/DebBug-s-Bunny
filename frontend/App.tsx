import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PerfilsScreen } from "./src/screens/PerfilsScreen";

export default function App() {
  return (
    <SafeAreaProvider>
      <PerfilsScreen />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
