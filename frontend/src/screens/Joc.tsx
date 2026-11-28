import { useEffect, useMemo, useState } from "react";
import type { GameContent, ImpactIndicatorId, Indicator, IndicatorValues } from "../api/types";
import { Carregant, ErrorView } from "../components/StatusView";
import { useJoc } from "../game/useJoc";
import { CamiScreen } from "./CamiScreen";
import { PerfilsScreen } from "./PerfilsScreen";
import { ReaccionsScreen } from "./ReaccionsScreen";
import { type EstatPlaca, SituacioScreen } from "./SituacioScreen";

/** Valors inicials de la plaça, per a la barra d'indicadors del primer torn. */
function estatInicial(indicadors: Indicator[]): EstatPlaca {
  const valors = {} as IndicatorValues;
  let convivencia = 50;
  for (const i of indicadors) {
    if (i.origen === "impactes") valors[i.id as ImpactIndicatorId] = i.valorInicial;
    else if (i.id === "convivencia") convivencia = i.valorInicial;
  }
  return { indicadors: valors, convivencia };
}

/** Tria quina pantalla es veu segons el punt de la partida. */
export function Joc({ content }: { content: GameContent }) {
  const { state, introduccio, comencar, decidir, seguent, reiniciar, tancaInvalidacio } = useJoc();
  const { pantalla } = state;

  // Com està la plaça abans de cada decisió: el darrer resultat o, en començar, els valors inicials.
  const inicial = useMemo(() => estatInicial(content.indicadors), [content.indicadors]);
  const [estat, setEstat] = useState<EstatPlaca>(inicial);
  useEffect(() => {
    if (pantalla.nom === "reaccions") {
      setEstat({
        indicadors: pantalla.resultat.indicadors.despres,
        convivencia: pantalla.resultat.convivencia.despres.valor,
      });
    } else if (pantalla.nom === "perfils" || pantalla.nom === "inici") {
      setEstat(inicial);
    }
  }, [pantalla, inicial]);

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
        indicadors={content.indicadors}
        estat={estat}
        introduccio={introduccio}
        enviant={pantalla.enviant}
        error={pantalla.error}
        onDecidir={decidir}
        propostes={content.propostes}
        propostaBloquejada={state.partida?.propostes?.[situacio.id]?.bloquejada ?? false}
        invalidacio={pantalla.invalidacio}
        onTancaInvalidacio={tancaInvalidacio}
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
