import type { GameContent } from "../api/types";
import { Carregant, ErrorView } from "../components/StatusView";
import { useJoc } from "../game/useJoc";
import { CamiScreen } from "./CamiScreen";
import { PerfilsScreen } from "./PerfilsScreen";
import { ReaccionsScreen } from "./ReaccionsScreen";
import { SituacioScreen } from "./SituacioScreen";

/** Tria quina pantalla es veu segons el punt de la partida. */
export function Joc({ content }: { content: GameContent }) {
  const { state, introduccio, comencar, decidir, seguent, reiniciar } = useJoc();
  const { pantalla } = state;

  if (pantalla.nom === "perfils") {
    return <PerfilsScreen perfils={content.perfils} onComencar={comencar} />;
  }
  if (pantalla.nom === "inici") {
    return pantalla.error ? (
      <ErrorView titol="No s'ha pogut començar la partida" missatge={pantalla.error} onRetry={comencar} />
    ) : (
      <Carregant missatge="Preparant el mandat…" />
    );
  }
  if (pantalla.nom === "final") {
    return <CamiScreen content={content} resum={pantalla.resum} error={pantalla.error} onReiniciar={reiniciar} />;
  }

  const situacio = content.situacions.find((s) => s.id === pantalla.seguent.situacioId);
  if (!situacio) {
    return (
      <ErrorView
        titol="Aquesta situació no és al joc"
        missatge={`El servidor ha demanat «${pantalla.seguent.situacioId}». Torna a començar.`}
        onRetry={reiniciar}
      />
    );
  }

  if (pantalla.nom === "situacio") {
    return (
      <SituacioScreen
        // La clau esborra el que s'havia triat quan canvia la situació.
        key={situacio.id}
        situacio={situacio}
        seguent={pantalla.seguent}
        introduccio={introduccio}
        enviant={pantalla.enviant}
        error={pantalla.error}
        onDecidir={decidir}
      />
    );
  }

  return (
    <ReaccionsScreen
      content={content}
      situacio={situacio}
      resposta={pantalla.resposta}
      resultat={pantalla.resultat}
      onSeguent={seguent}
    />
  );
}
