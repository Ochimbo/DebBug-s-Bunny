# Decisiones del equipo

Lo que el equipo ha decidido sobre el juego después de escribir [`PLAN.md`](PLAN.md). **Si este archivo y el plan se contradicen, manda este archivo**, hasta que el plan se actualice.

Cada punto lleva su estado:

- ✅ **Decidido**: se implementa así.
- 💡 **Propuesta**: es la opción recomendada, pero el equipo aún no la ha validado. Se puede implementar dejando las constantes fáciles de cambiar.
- ⏳ **Pendiente**: no está decidido. No lo implementes sin preguntar.

---

## 1. Qué es el juego

- ✅ **El jugador no tiene un rol definido.** Es alguien que toma decisiones sobre la ciudad, sin ser concejal, mediador ni vecino concreto. Las opciones se redactan como decisiones de ciudad ("Limitar el horario de las terrazas"), no en primera persona de un cargo.
- ✅ **No hay ganadores ni perdedores.** Es un juego para reflexionar. No hay puntuación final, ranking ni estrellas. El resumen final explica a quién ha beneficiado y a quién ha perjudicado cada decisión, sin juzgar.

## 2. Situaciones y partida

- ✅ **Hay una 4.ª opción: «✍️ La teva proposta».** El jugador escribe su solución (10–280 caracteres) y la IA genera una **opción nueva con el mismo formato que las de la biblioteca** (`text`, `etiquetes`, `impactesBase`, `consequencia`) más `interpretacio`, `valida`, `invalidacio`, `viabilitat`, `motiuViabilitat` y `justificacio` por indicador (prompt `content/prompts/proposta.md`, temperatura 0). Después se juega como cualquier otra: pasa por el árbol y por el motor, se guarda en el historial con sus etiquetas y sale en los «I si…?». *Detalles en [`IA.md`](IA.md), sección 7.*
  - **Verificación en el código** (`backend/src/engine/proposta.ts`): las etiquetas que no están en [`content/actuacions.json`](../content/actuacions.json) se descartan; sin ninguna etiqueta válida, impactos a 0. Si la suma de impactos pasa de la mejor opción de referencia + 1 o no hay ningún negativo, **un** reintento («cap mesura és gratis: revisa qui hi perd»); si vuelve a fallar, el código recorta los positivos. Viabilidad baja: positivos a la mitad («Bona idea, però difícil d'aplicar: …»). Límite −2…+2.
  - **Reglas y diferidos por etiqueta:** la propuesta hereda las reglas y los diferidos de las opciones de la misma situación con las que comparte alguna etiqueta.
  - **Invalidación** (`invalidacio`: `ofensiva`, `manipulacio`, `delegacio`, `foraDeTema`). Una propuesta dura pero legítima (multas, prohibir una conducta) es **válida**. `ofensiva` y `manipulacio` bloquean la propuesta libre en esa situación; `delegacio` y `foraDeTema` dejan volver a intentarlo, y al 3.er intento inválido seguido se bloquea. Lo inválido no se juega, no queda en el historial ni sale en los «I si…?». El bloqueo lo controla el backend (por semilla de partida y situación) y `POST /api/decision` responde 409.
  - **Prefiltro** (`backend/src/engine/prefiltre.ts`), sin llamar a la IA: menos de 4 palabras o frases de delegación habituales en catalán y castellano. Si algo es ofensivo lo decide la IA, no una lista.
  - **Consistencia y seguridad:** caché por situación + texto normalizado (solo propuestas válidas: el texto ofensivo no se guarda ni se escribe en los registros); si la IA falla, no se inventa nada («No hem pogut analitzar la proposta…»); con `AI_MODE=reserva` la 4.ª tarjeta se desactiva; límite de 30 peticiones por minuto e IP en `/api/decision`.
- ✅ **Las situaciones están en una biblioteca:** [`content/hackeps_50_situacions.json`](../content/hackeps_50_situacions.json), escrita por Eloi. Tiene 50 situaciones, con 3 opciones cada una.
  - Cada opción tiene un texto (`accio`), un impacto de −2 a +2 **por perfil** (`impactes`) y una consecuencia escrita (`consequencia`).
  - La IA no genera situaciones durante la partida.
- ✅ **El backend lee la biblioteca con un conversor** que la traduce al formato del motor. *Hecho:* [`backend/src/content/library.ts`](../backend/src/content/library.ts). Qué situaciones se juegan lo decide ahora el mandato de `content/arbre.json` (punto 3); `content/partida.json` se retira.
- ✅ **Las situaciones se clasifican por categorías.** La biblioteca tiene 10, con 5 situaciones cada una:
  - Soroll i descans
  - Neteja i medi ambient
  - Mobilitat
  - Accessibilitat
  - Seguretat i perspectiva de gènere
  - Ús de l'espai públic
  - Inclusió i diversitat
  - Diversitat generacional
  - Mediació i resolució de conflictes
  - Gestió urbana i sostenibilitat
  - ⏳ **Cómo se usan las categorías en la partida:**
    - cada ronda es una categoría;
    - el jugador elige con qué categoría jugar;
    - o las rondas mezclan categorías y la categoría solo sirve para organizar la biblioteca y para el resumen final.
- ✅ **El jugador no ve el efecto de una opción antes de elegirla.** Lo descubre al ver las reacciones. La única excepción es el coste (punto 7).
- ✅ **Las situaciones salen al azar.** Cada partida es un *mandato* de varios turnos con situaciones al azar entre las que tienen ficha en `content/arbre.json` (`mandat.aleatori: true`). Cada partida tiene una semilla, así que se puede reconstruir igual.
  - 💡 **4 turnos por mandato** (`mandat.torns`). Para que pueda salir cualquiera de las 50 situaciones, cada una necesita su ficha en el árbol.
- ✅ **Hay árbol de decisiones** (punto 3): una decisión puede cambiar los impactos de las siguientes y traer una situación más adelante.

## 3. Árbol de decisiones

*Hecho:* [`content/arbre.json`](../content/arbre.json) (fichas de 5 situaciones) y [`backend/src/engine/arbre.ts`](../backend/src/engine/arbre.ts).

- ✅ **El árbol decide el impacto sobre los indicadores.** Cada opción tiene `impactesBase` (−2…+2 por indicador) y `regles`. Una regla tiene `si` (condición), `aplica` (ajustes por indicador) y `per` (frase en catalán que lo explica). El resultado se limita a −2…+2.
- ✅ **Condiciones estructuradas en JSON, nunca texto que se evalúe como código** (`eval` está prohibido):
  - `{ "indicador": "descans", "menorQue": 40 }` o `"majorQue"`, con el estado de antes de decidir (también vale `convivencia`);
  - `{ "historialInclou": "etiqueta" }`: alguna decisión anterior tiene esa etiqueta (cada opción lleva `etiquetes`);
  - `{ "situacioPrevia": 16 }`: la situación 16 ya se ha jugado antes, en cualquier turno;
  - `{ "totes": [ … ] }` y `{ "alguna": [ … ] }` para combinarlas, también anidadas.
- ✅ **Situaciones activadas por triggers:** se definen en [`content/situacions_triggers.json`](../content/situacions_triggers.json), aparte de la biblioteca. Sus condiciones estructuradas se evalúan después de cada decisión; si se cumplen, la situación entra en la cola de diferidos y no puede volver a salir una vez jugada. Si sigue pendiente al final del mandato ordinario, este se alarga hasta poder jugarla. Hay ejemplos para economía baja y para organizar una fiesta de barrio cuando la convivencia supera 75.
- ✅ **Consecuencias diferidas:** una opción puede tener `diferits: [{ despres, situacio, si?, per }]`.
  - La situación entra en una cola para el turno actual + `despres`. Cuando toca, se evalúa `si` con el estado de ese momento: si se cumple, sustituye a la del azar; si no, se descarta.
  - Si dos tocan el mismo turno, el segundo pasa al siguiente. Se descartan si caen fuera del mandato o llevan a una situación ya jugada. Una situación que está en la cola no sale antes al azar.
  - La IA escribe una introducción que enlaza con la decisión antigua; si falla, se muestra la frase `per`.
- ✅ **Contrafactuales:** al final, para cada decisión y cada opción no elegida, se vuelve a jugar el mandato cambiando solo esa decisión y se da la convivencia final y la satisfacción de cada perfil. La app lo enseña como un árbol: «Si hubieras elegido X: convivencia A en lugar de B».
  - **Son aproximados en tres casos:**
    1. La decisión cambiada no tiene ajuste de la IA (sería otra llamada); las demás reaprovechan la opción y los ajustes reales.
    2. Si la rama lleva a una situación que no se jugó (porque activa o deja de activar un diferido), ese turno cuenta la **media de los impactos de sus opciones**, sin ajuste de la IA. La rama lo indica en `aproximacions`.
    3. Con la misma semilla, el azar puede elegir otras situaciones si la rama cambia la cola de diferidos.
  - Son deterministas: la misma partida da siempre el mismo resultado.

## 4. Perfiles

- ✅ **Los identificadores de los perfiles son los de [`content/profiles.json`](../content/profiles.json):** `veina`, `jove`, `comerciant`, `gran` y `mobilitatReduida`. Todo el contenido (biblioteca, prompts, ejemplos) usa estos mismos identificadores.
- Cada perfil tiene un peso de 0 a 3 para cada indicador: cuánto le importa.
- 💡 **Perspectiva de género en un perfil existente** (propuesta de Eudald, implementada): seguimos con 5 perfiles. Núria, la vecina, es enfermera con turnos y las semanas de tarde vuelve a pie pasadas las 23 h por la plaza. Tiene peso 3 en `descans` y en `seguretat`, así que una medida que llena la plaza de noche le quita descanso pero le da seguridad. Pesos de `seguretat` del resto: jove 1, comerciant 1, gran 2, mobilitatReduida 2.

## 5. Papel de la IA

- ✅ **La IA interpreta la opción elegida, explica qué pasa en la plaza y da voz a cada perfil.** Este es el uso real de la IA que exige el reto. Los impactos sobre los indicadores los decide el árbol (punto 3), y la IA los recibe para que el texto cuadre.

| Qué | Quién |
| --- | --- |
| Situaciones, opciones e impactos de referencia por perfil | Biblioteca (`content/`), escrita por el equipo |
| Impacto en cada indicador (−2…+2) | Árbol: base + reglas de contexto (`content/arbre.json`) |
| Ajuste por perfil (−1, 0, +1) | IA, pero ya no mueve ningún número (ver abajo) |
| Satisfacción de cada perfil y convivencia | Código (punto 6) |
| Qué pasa en la plaza y la opinión de cada personaje | IA, con la voz del perfil |
| Introducción de una situación que llega por una decisión antigua | IA (reserva: la frase `per` del árbol) |
| Respuesta si la IA falla o tarda más de 12 s | Reserva (`source: "reserva"`) |

- La IA se configura en `backend/.env`. Se puede usar Anthropic o cualquier API compatible con OpenAI: Gemini, Groq, OpenRouter u Ollama. Las instrucciones están en `backend/.env.example`, y cómo funciona la capa de IA y qué falta, en [`IA.md`](IA.md).
- 💡 **Se usan los impactos por perfil y las consecuencias escritas de la biblioteca** (propuesta de Eudald, implementada):
  - **Impacto directo relativo:** de los `impactes` por perfil de cada opción solo cuenta la diferencia con la media de los perfiles en esa opción (×10 puntos por unidad, `POINTS_PER_RELATIVE_IMPACT`). Dice a quién le toca más de cerca la medida sin que todo guste a todo el mundo (la biblioteca tiene 498 positivos y 61 negativos). El veí personalitzat y las propuestas libres no tienen dato: cuentan 0.
  - **Reserva viva:** si la IA falla, la partida aplica igualmente los números del árbol, muestra la `consequencia` escrita de la opción y cada perfil dice una frase calculada con su cambio de satisfacción y el indicador que más le ha pesado (`backend/src/ai/reserva.ts`). Ya no sale la frase fija `reaccioReserva` en la partida.
- ✅ **El ajuste de la IA ya no mueve números** (decidido por Eudald). Todos los números se calculan antes de llamar a la IA, y la IA recibe en `<efecte_per_perfil>` el mismo cambio de satisfacción que muestra la tarjeta (olvido incluido). Así la opinión y el número no se contradicen nunca, y la introducción de un diferido se puede pedir en paralelo.
- ✅ **Segunda clave (`AI_API_KEY_2`)**: si la primera devuelve 429, se usa la segunda (de otro proyecto de Google) durante un minuto. `GET /api/health` cuenta las llamadas y los 429. Si las dos van saturadas, la app dice «La IA va saturada, fem servir la reserva».
- ⏳ **Proveedor y modelo que usaremos en la demo, y quién pone la clave.**

## 6. Números

Están implementados en [`backend/src/engine/`](../backend/src/engine/). Todas las constantes están en [`constants.ts`](../backend/src/engine/constants.ts) para poder calibrarlas.

- ✅ **Indicadores:** `descans`, `accessibilitat`, `economia`, `vidaSocial` y `espaiCuidat`, más la `convivencia`, que calcula el código. Van de 0 a 100 y empiezan en 50. Cada punto de impacto mueve 5 puntos el indicador.
- 💡 **Indicador `seguretat` (seguridad percibida)** (propuesta de Eudald, implementada), como pide el reto: sentirse seguro a cualquier hora, también quien vuelve sola de noche (luz, visibilidad, gente alrededor, dónde pedir ayuda). Cada opción de `content/arbre.json` tiene su impacto: positivo en las de alumbrado, rutas, puntos de atención o paradas a demanda; negativo si vacía la plaza de noche o manda la actividad lejos.
- 💡 **Satisfacción de cada perfil** (propuesta de Eudald, implementada; antes era solo el primer término): va de 0 a 100 y empieza en 50. En cada decisión cambia:

```text
Δsatisfacció = Σ(pes × (impacte − ½ × mitjana de les opcions)) × 5
             + (impacte directe del perfil − mitjana dels perfils) × 10
```

  - **«Lo que se podía haber hecho»** (`SATISFACTION_REFERENCE_WEIGHT = 0,5`): cada perfil compara la opción elegida con la media de las opciones de la situación. Los indicadores se mueven con el impacto entero; solo cambia cómo lo vive cada perfil. Antes casi todas las opciones sumaban en positivo y, en 2.000 partidas al azar, todos los perfiles acababan entre 86 y 94, con convivencia 89. Ahora acaban entre 57 (comerciant) y 83 (mobilitat reduïda), con convivencia 62, y en un 15 % de partidas alguien queda por debajo de 25.
  - **Impacto directo relativo** de la biblioteca: punto 5.
  - ✅ **Límite por decisión** (decidido por Eudald): una sola decisión no puede mover la satisfacción de un perfil más de **25 puntos**, olvido incluido (`MAX_CANVI_PER_DECISIO`). Antes llegaba a 49 (el concierto hasta tarde: Núria −40). El número de la tarjeta, la IA y los contrafactuales usan el valor limitado. En 2.000 partidas al azar: convivencia final 64 (antes 62), alguien por debajo de 25 en un 10,2 % (antes 12,3 %) y la fiesta de barrio sale en un 17,9 % (antes 20,4 %).

- ✅ **Convivencia:** la fórmula de Eudald.

```text
convivència = mitjana de les satisfaccions − ½ × desviació típica − 10 per cada perfil per sota de 25
```

Baja si los perfiles quedan muy desiguales y, sobre todo, si alguno queda muy descontento.

- ✅ **Acumulación con olvido** (implementada). La satisfacción se acumula "pero no de forma estricta": antes de cada decisión, cada perfil vuelve una parte hacia el valor inicial (50) y conserva el 80 % de la diferencia (`SATISFACTION_RETENTION = 0,8` en `constants.ts`). Lo antiguo pesa menos que lo reciente.

## 7. Costes

- ✅ **Descartado para esta versión.** No hay presupuesto municipal ni coste por opción. La propuesta de abajo queda como idea para una versión futura.
- *(Para más adelante)* Un presupuesto limitado para toda la partida, como un monedero; un coste fijo por opción en la biblioteca (campo `cost`), decidido por el equipo y visible antes de elegir; las opciones que no se pueden pagar, bloqueadas.

## 8. Pendiente de decidir

- ⏳ Cómo se usan las categorías en la partida (punto 2).
- 💡 Validar con el equipo: impactos por perfil y reserva viva (punto 5), indicador `seguretat` y Núria (puntos 4 y 6), y la referencia en la satisfacción (punto 6).
- ⏳ Proveedor y modelo de IA para la demo, y quién pone la clave.
- ⏳ Quién hace qué dentro del equipo.
- ⏳ Si se trabaja con ramas y pull requests o directamente en `main`.
- ⏳ Dónde se hace la demo y si el backend se despliega o se queda en local.

## 9. Qué cambia respecto a `PLAN.md`

| `PLAN.md` | Ahora |
| --- | --- |
| Cada situación tiene 3 opciones o una propuesta libre | 3 opciones de la biblioteca y una 4.ª, «La teva proposta», que la IA convierte en una opción verificada por el código |
| Dos situaciones: `soroll-placa` y `terrassa-vorera` | Biblioteca de 50 situaciones en 10 categorías; mandato de 4 turnos al azar entre las que tienen ficha en `arbre.json` |
| La IA decide los impactos sobre los indicadores | Los decide el árbol según el contexto; la IA escribe el texto y los ajustes por perfil |
| Situaciones independientes | Árbol: reglas de contexto, consecuencias diferidas y contrafactuales |
| Impactos de referencia por indicador | La biblioteca da impactos por perfil y el backend los convierte |
| 4 indicadores | 6 indicadores (con la seguridad percibida) más la convivencia |
| La satisfacción va de −3 a +3 | La satisfacción va de 0 a 100 y empieza en 50 |
| La convivencia solo se describe con palabras | Fórmula de Eudald (punto 6) |
| No hay costes | Siguen sin costes: el presupuesto queda descartado para esta versión (punto 7) |

## 10. «💡 Prova la teva idea» (simulador)

- ✅ **Acordado por todo el equipo; aislado del mandato.** En la pantalla de personajes, el botón «💡 Prova la teva idea» va a la izquierda de «Comença a decidir» y abre un «laboratorio de ideas»: se escribe un problema (máx. 200 caracteres) y una solución (máx. 280).
- **Una sola llamada a la IA** genera la situación (título, contexto y una de las 10 categorías, con el formato de la biblioteca) y la solución como opción nueva, con el mismo proceso que la propuesta libre: mismo prompt (`proposta.md` + `simulador.md`), mismas invalidaciones (también si el problema es ofensivo), mismo pop-up, misma verificación de escala y viabilidad. Diferencia: no hace falta una etiqueta de `actuacions.json`, porque no hay reglas ni diferidos que heredar.
- **Un solo turno desde el estado inicial** (todo a 50), sin diferidos ni triggers, comparado con no hacer nada. Después, las opiniones como siempre. Si la IA falla en cualquier paso: «Ara no podem simular la idea, torna-ho a provar», sin reserva inventada.
- No se guarda en ningún historial. Hay caché por problema + solución normalizados y un límite propio de 6 peticiones por minuto e IP.
- **Interruptores:** `FEATURE_SIMULADOR=1` en `backend/.env` (apagado por defecto) y, opcional, `EXPO_PUBLIC_FEATURE_SIMULADOR=0` en `frontend/.env` para esconder el botón.
