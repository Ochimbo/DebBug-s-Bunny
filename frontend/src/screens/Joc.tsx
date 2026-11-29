import { type ReactNode, useEffect, useMemo, useState } from "react";
import type { GameContent, ImpactIndicatorId, Indicator, IndicatorValues, VeiPersonalitzat } from "../api/types";
import { ProveidorMenu } from "../components/Menu";
import { Carregant, ErrorView } from "../components/StatusView";
import { useJoc } from "../game/useJoc";
import { useVeiPersonalitzat } from "../game/useVeiPersonalitzat";
import { CamiScreen } from "./CamiScreen";
import { PerfilsScreen } from "./PerfilsScreen";
import { ReaccionsScreen } from "./ReaccionsScreen";
import { type EstatPlaca, SituacioScreen } from "./SituacioScreen";
import { SimuladorScreen } from "./SimuladorScreen";
import { VeiPersonalitzatScreen } from "./VeiPersonalitzatScreen";

/**
 * Interruptor de l'app per a «💡 Prova la teva idea». Per defecte segueix el del backend; amb
 * `EXPO_PUBLIC_FEATURE_SIMULADOR=0` a `frontend/.env`, el botó no surt encara que el backend l'ofereixi.
 * (Expo només injecta la variable si s'hi accedeix exactament així.)
 */
const SIMULADOR_APP = process.env.EXPO_PUBLIC_FEATURE_SIMULADOR !== "0";

/** Valors inicials de la plaça, per a la barra d'indicadors del primer torn. */
function estatInicial(indicadors: Indicator[]): EstatPlaca {
  const valors = {} as IndicatorValues;
  let convivencia = 50;
  for (const i of indicadors) {
    if (i.origen === "impactes") valors[i.id as ImpactIndicatorId] = i.valorInicial;
    else if (i.id === "convivencia") convivencia = i.valorInicial;
  }
  // Abans de la primera decisió tothom té la satisfacció inicial.
  return { indicadors: valors, convivencia, satisfaccio: {} };
}

/** Tria quina pantalla es veu segons el punt de la partida. */
export function Joc({ content }: { content: GameContent }) {
  const { state, introduccio, comencar, decidir, seguent, reiniciar, tancaInvalidacio } = useJoc();
  const { pantalla } = state;
  const configVei = content.creacioVei;
  const veinat = useVeiPersonalitzat(configVei?.opcions);
  const [assistentObert, setAssistentObert] = useState(false);
  const [simuladorObert, setSimuladorObert] = useState(false);
  // Els dos interruptors: el del backend (FEATURE_SIMULADOR, que arriba a /api/game) i el de l'app.
  const simuladorActiu = SIMULADOR_APP && content.simulador?.disponible === true;
  const [incloureVei, setIncloureVei] = useState(true);
  const veiSeleccionat = incloureVei ? veinat.vei : undefined;
  const vei = pantalla.nom === "perfils" ? veiSeleccionat
    : pantalla.nom === "inici" ? pantalla.vei
    : state.partida?.vei;
  const contingutPartida = useMemo(
    () => vei ? { ...content, perfils: [...content.perfils, vei] } : content,
    [content, vei],
  );

  // Com està la plaça abans de cada decisió: el darrer resultat o, en començar, els valors inicials.
  const inicial = useMemo(() => estatInicial(content.indicadors), [content.indicadors]);
  const [estat, setEstat] = useState<EstatPlaca>(inicial);
  useEffect(() => {
    if (pantalla.nom === "reaccions") {
      setEstat({
        indicadors: pantalla.resultat.indicadors.despres,
        convivencia: pantalla.resultat.convivencia.despres.valor,
        satisfaccio: pantalla.resultat.estat.satisfaccio,
      });
    } else if (pantalla.nom === "perfils" || pantalla.nom === "inici") {
      setEstat(inicial);
    }
  }, [pantalla, inicial]);

  // Totes les pantalles del joc tenen el menú (torna a començar, personatges, com es juga, mode fosc…).
  const ambMenu = (pantallaJoc: ReactNode) => (
    <ProveidorMenu perfils={contingutPartida.perfils} satisfaccio={estat.satisfaccio} onReiniciar={reiniciar}>
      {pantallaJoc}
    </ProveidorMenu>
  );

  if (pantalla.nom === "perfils") {
    // «💡 Prova la teva idea»: apart del mandat, no toca la partida.
    if (simuladorObert && simuladorActiu) {
      return ambMenu(<SimuladorScreen content={content} onTanca={() => setSimuladorObert(false)} />);
    }
    if (assistentObert && configVei) {
      const desaVei = async (fitxa: VeiPersonalitzat) => {
        await veinat.desa(fitxa);
        if (!veinat.vei) setIncloureVei(true);
        setAssistentObert(false);
      };
      return (
        <VeiPersonalitzatScreen
          config={configVei}
          vei={veinat.vei}
          onDesa={desaVei}
          onTanca={() => setAssistentObert(false)}
        />
      );
    }
    return ambMenu(
      <PerfilsScreen
        perfils={content.perfils}
        onComencar={() => comencar(configVei ? veiSeleccionat : undefined)}
        {...(simuladorActiu ? { onProvaIdea: () => setSimuladorObert(true) } : {})}
        gestioVei={configVei && {
          desat: veinat.vei,
          inclos: incloureVei,
          carregant: veinat.carregant,
          error: veinat.error,
          onObre: () => setAssistentObert(true),
          onCanviaInclos: () => setIncloureVei((inclos) => !inclos),
          onElimina: veinat.elimina,
        }}
      />
    );
  }
  if (pantalla.nom === "inici") {
    return ambMenu(pantalla.error ? (
      <ErrorView titol="No s'ha pogut començar la partida" missatge={pantalla.error} onRetry={() => comencar(pantalla.vei)} />
    ) : (
      <Carregant missatge="Preparant el mandat…" />
    ));
  }
  if (pantalla.nom === "final") {
    return ambMenu(<CamiScreen
        content={contingutPartida}
        resum={pantalla.resum}
        error={pantalla.error}
        onReiniciar={reiniciar}
        satisfaccio={estat.satisfaccio}
      />);
  }

  const situacio = content.situacions.find((s) => s.id === pantalla.seguent.situacioId);
  if (!situacio) {
    return ambMenu(
      <ErrorView
        titol="Aquesta situació no és al joc"
        missatge={`El servidor ha demanat «${pantalla.seguent.situacioId}». Torna a començar.`}
        onRetry={reiniciar}
      />
    );
  }

  if (pantalla.nom === "situacio") {
    return ambMenu(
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

  return ambMenu(
    <ReaccionsScreen
      content={contingutPartida}
      situacio={situacio}
      resposta={pantalla.resposta}
      resultat={pantalla.resultat}
      onSeguent={seguent}
    />
  );
}
