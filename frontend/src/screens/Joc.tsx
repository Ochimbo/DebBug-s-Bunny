import type { GameContent } from "../api/types";
import { useJoc } from "../game/useJoc";
import { PerfilsScreen } from "./PerfilsScreen";
import { ReaccionsScreen } from "./ReaccionsScreen";
import { SituacioScreen } from "./SituacioScreen";

/** Tria quina pantalla es veu segons el punt de la partida. */
export function Joc({ content }: { content: GameContent }) {
  const { state, comencar, decidir, seguent } = useJoc(content);
  const { pantalla } = state;
  const total = content.situacions.length;

  if (pantalla.nom === "perfils") {
    return <PerfilsScreen perfils={content.perfils} onComencar={comencar} />;
  }

  const situacio = content.situacions[pantalla.index];
  if (!situacio) {
    return <PerfilsScreen perfils={content.perfils} onComencar={comencar} />;
  }

  if (pantalla.nom === "situacio") {
    return (
      <SituacioScreen
        // La clau esborra el que s'havia triat quan canvia la situació.
        key={situacio.id}
        situacio={situacio}
        numero={pantalla.index + 1}
        total={total}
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
      esUltima={pantalla.index + 1 >= total}
      onSeguent={seguent}
    />
  );
}
