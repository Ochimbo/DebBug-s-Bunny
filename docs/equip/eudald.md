# Eudald

## En curso

*Nada ahora mismo.*

## Hecho

- **Roles del equipo en el `README.md`**, a partir de lo que cada uno tiene en `docs/equip/`.
- **Límite de 25 puntos por decisión** en la satisfacción de cada perfil (`MAX_CANVI_PER_DECISIO` en `backend/src/engine/constants.ts`, aplicado en `resolveTurn`). Tests nuevos en `backend/test/engine.test.ts`; actualizados los valores de calibración y el test de la fiesta (ahora necesita dos turnos buenos para pasar de 75: en uno nadie pasa de 75). Detalles en `docs/DECISIONS.md`, punto 6.
- **Veí personalitzat inclusiu** (acordado con Eloi): «Crea el teu veí» ofrece la prioridad «Inclusió i diversitat» (pesa en `accessibilitat`) y cuatro necesidades nuevas: «Fa poc que viu al barri» (`vidaSocial`), «Encara està aprenent el català i el castellà» (`accessibilitat`), «Té sensibilitat sensorial» (`descans`) y «Té pocs recursos econòmics» (sin indicador; lo recoge la IA). El prompt pide tratarlo sin estereotipos. Así se puede crear el perfil al que se refieren las situaciones 31–35 (`backend/src/content/veiPersonalitzat.ts`, `content/prompts/veiPersonalitzat.md`, test nuevo `backend/test/veiPersonalitzat.test.ts`).
- **Pacte per la Convivència i el Civisme en el resumen final**: la «Lectura del mediador» acaba con un apartado fijo que relaciona la partida con el Pacte (sale también con la reserva), y el prompt del mediador conoce el marco sin atribuirle contenidos (`frontend/src/screens/CamiScreen.tsx`, `content/prompts/mediador.md`).
- **Barra de 7 indicadores a 360 px**: comprobada.
- **Arreglos para la demo**: la IA recibe en `<efecte_per_perfil>` el mismo cambio que muestra la tarjeta (olvido incluido) y su `ajust` ya no mueve números; la introducción del diferido siguiente se pide en paralelo con las reacciones; segunda clave `AI_API_KEY_2` cuando la primera da 429; contadores en `GET /api/health`; aviso «La IA va saturada, fem servir la reserva». `DECISIONS.md`: acumulación con olvido (✅) y presupuesto descartado.
- **«💡 Prova la teva idea»** (simulador aislado del mandato, `FEATURE_SIMULADOR`): `backend/src/simulador.ts`, `POST /api/simular`, `content/prompts/simulador.md`, `npm run provar -- --simular`, `frontend/src/screens/SimuladorScreen.tsx`. Reaprovecha el bucle de la propuesta libre (`analitzaAmbReintent`), las invalidaciones, el pop-up, las opiniones y la pantalla de reacciones. Tests en `backend/test/app.test.ts` y `frontend/src/game/simulador.test.ts`.

- **Seguretat percebuda, perfils més diferenciats i reserva viva** (💡 pendiente de validar con el equipo; detalles en `docs/DECISIONS.md`, puntos 4, 5 y 6):
  - Indicador nuevo `seguretat` con su impacto en las 156 opciones de `content/arbre.json`, en los prompts y en la app (icona de fanal). Perspectiva de género en Núria (enfermera con turnos que vuelve a pie de noche, peso 3), sin añadir perfiles.
  - Satisfacción respecto a «lo que se podía haber hecho» (media de las opciones) e impacto directo de la biblioteca relativo entre perfiles. En 2.000 partidas al azar, la convivencia final baja de 89 a 62 y los perfiles ya no acaban todos contentos. Actualizada la calibración de `backend/test/arbre.test.ts`.
  - Reserva viva (`backend/src/ai/reserva.ts`): consecuencia de la biblioteca y una frase por perfil según su cambio. Los veïns personalitzats guardados antes reciben el peso de `seguretat` a partir de sus prioridades.
  - No se ha tocado la biblioteca de Eloi ni los triggers de Ferran.
- En «Per què ha passat això», el nombre del indicador sale en negrita y con su nombre de `indicators.json` («Vida social»), no con el id del código (`frontend/src/screens/ReaccionsScreen.tsx`).
- **Opiniones coherentes con la satisfacción**: en 2.000 partidas al azar, en un 28 % de reacciones la IA no podía saber si el perfil ganaba o perdía (solo veía los impactos). Ahora el backend calcula el cambio de cada perfil antes de llamar a la IA y se lo pasa con su motivo (`<efecte_per_perfil>`); el ajuste de la IA no puede contradecirlo (`ajustCoherent`). La reserva usa el mismo motivo. Pendiente de decidir: la tarjeta sigue mostrando el cambio con el olvido incluido.

- Plan de implementación por fases en [`docs/PLAN.md`](../PLAN.md) (en catalán): mecánica, uso de la IA, calibración de perfiles, fases, qué se puede recortar y cómo arrancar en local.
- **Fase 0**: esqueleto conectado.
  - `backend/`: Node + Express + TypeScript (sustituye al esqueleto Python/FastAPI). `GET /api/health` y `GET /api/game`; lee y valida `content/` con zod al arrancar y escucha en `0.0.0.0` para que llegue el móvil.
  - `frontend/`: app Expo (React Native + TypeScript), sin código nativo. Muestra los 5 perfiles que sirve el backend. Funciona con Expo Go y con Expo web.
  - La app encuentra el backend sola: usa la IP con la que Expo Go se conecta al portátil (o `localhost` en la web). `EXPO_PUBLIC_API_URL` es opcional. Lógica en `frontend/src/api/resolveApiUrl.ts`, con 9 tests.
  - `package.json` de la raíz con atajos (`dev:backend`, `dev:app`, `provar`, `test`, `typecheck`) y `.gitignore` actualizado.
- **Prototipo del núcleo del juego** (sin frontend): entra una situación y la respuesta del jugador (texto libre o una opción) y sale qué pasa en la plaza y la opinión de cada personaje.
  - `content/profiles.json`: 5 fichas (`veina`, `jove`, `comerciant`, `gran`, `mobilitatReduida`) con nombre, edad, rol, necesidades, molestias, horarios, tono de voz, pesos de 0 a 3 y una frase de reserva. `content/indicators.json`: 5 indicadores de impacto (descans, accessibilitat, economia, vidaSocial, espaiCuidat) y la convivencia, que calcula el código.
  - `content/prompts/reaccions.md`: prompt con la respuesta del jugador entre delimitadores y tratada como datos, solo JSON, catalán coloquial, ganadores y perdedores, sin estereotipos ni nombres reales, y 2 ejemplos completos (uno válido y uno no válido).
  - `backend/src/engine/`: funciones puras. Las constantes están en `constants.ts` para calibrarlas.
    - Impactos ×5 puntos, entre 0 y 100.
    - Satisfacción = Σ(peso × impacto) × 5 + ajuste de la IA × 5.
    - Convivencia = media − ½ desviación típica − 10 por cada perfil por debajo de 25.
    - Si la respuesta no es válida, no cambia ningún número.
  - `backend/src/ai/`: esquema zod de la salida de la IA, proveedor configurable en `backend/.env` (`anthropic` con el SDK oficial o cualquier API compatible con OpenAI), 12 s de tiempo límite, un reintento si el JSON no es válido y respuesta de reserva con `source: "reserva"`.
  - `backend/src/decision.ts`: el núcleo que usan `npm run provar -- "<situació>" "<resposta>"` y `POST /api/decision` (`situacioId`, `resposta` y, opcionalmente, `estat`).
  - Tests con vitest (`npm test` en `backend/`).
- **Pantallas de situación y de reacciones** en la app, conectadas a `POST /api/decision` (`frontend/src/screens/`, `components/`, `game/`).
  - Flujo: perfiles → situación → reacciones → situación siguiente → volver a empezar. El estado que devuelve el backend se envía con la decisión siguiente.
  - Situación: la categoría y las 3 opciones de la biblioteca, sin texto libre.
  - Reacciones: qué pasa en la plaza, una tarjeta por personaje con la opinión y el cambio de satisfacción, los indicadores y la convivencia antes y después, y avisos de «Resposta de reserva» y de propuesta no válida. Los cambios llevan signo y flecha, no solo color.
  - El flujo es un reducer puro (`game/flow.ts`) con tests; `postDecision` espera hasta 35 s para que quepan la IA y el reintento.
  - Backend: un JSON mal formado ahora da 400 (antes 500) y los errores de validación llegan como texto limpio.
- **Biblioteca de situaciones en el juego**: el backend lee `content/hackeps_50_situacions.json` (de Eloi) tal como está, sin modificarlo, con un conversor en `backend/src/content/library.ts`. Si la biblioteca nombra un perfil que no existe, el backend no arranca y dice dónde está el error.
  - `content/partida.json` dice qué situaciones se juegan y en qué orden. Ahora: la 2 («Terrasses fins tard») y la 16 («Terrasses que ocupen voreres»), las equivalentes a las dos que teníamos. Se retira `content/scenarios/`. *(Ahora lo sustituye `content/arbre.json`.)*
  - Sin texto libre, como dice `DECISIONS.md`: `POST /api/decision` solo acepta `opcioId` (el servidor pone el texto de la opción) y responde 400 a una `resposta` escrita. La app muestra la categoría y las 3 opciones, sin campo de texto. `npm run provar` sigue aceptando texto porque es una herramienta de desarrollo.
  - `/api/game` solo envía el texto de cada opción: los impactos y las consecuencias de la biblioteca no llegan a la app.
- **Documentación al día con el código**, para que Kiara siga con la IA:
  - [`docs/IA.md`](../IA.md) (nuevo): cómo funciona la capa de IA, cómo configurarla y probarla, y qué falta, por orden de prioridad.
  - [`docs/PLAN.md`](../PLAN.md) reescrito con el estado real y las fases hechas.
  - Datos actualizados en `README.md` y `docs/DECISIONS.md` (lo que ya está hecho y dónde mirar), sin cambiar ninguna decisión.
  - En el prompt, el jugador «tria una de les mesures» en lugar de «respon amb una mesura».
- **Expo SDK 58** en la app (antes 57), probat amb l'Expo Go del mòbil: carrega i funciona sense errors. `expo-doctor` passa els 20 controls.
- **`npm run setup`** (`scripts/setup.mjs`): instala de una vez las dependencias exactas del backend y de la app (`npm ci`) y crea `backend/.env` si no existe.
- **Árbol de decisiones** (detalles en `docs/DECISIONS.md`, punto 3):
  - `content/arbre.json`: fichas de 5 situaciones (impactos base, reglas de contexto, etiquetas y diferidos) y mandato de 4 turnos al azar. Sustituye a `content/partida.json`.
  - `backend/src/engine/arbre.ts`: condiciones en JSON (sin `eval`), reglas, cola de diferidos, reconstrucción de la partida a partir de `{ llavor, historial }` y contrafactuales deterministas.
  - API: `POST /api/partida`, `/api/decision` (con la partida), `/api/introduccio` y `/api/resum`. La IA recibe los impactos decididos y escribe la introducción de los diferidos (prompt `content/prompts/introduccio.md`).
  - App: el backend dice qué situación toca; «Per què ha passat això» en las reacciones; pantalla final con el camino como un árbol y «Si haguessis triat X…».
- **Mediador final** (`backend/src/ai/mediador.ts`, prompt `content/prompts/mediador.md`): `POST /api/resum` añade una lectura neutra de la partida (a quién ha beneficiado y a quién ha perjudicado cada decisión). Si la IA falla o tarda, hay una síntesi de reserva. La pantalla final la muestra como «Lectura del mediador». Tests en `backend/test/app.test.ts`.
- **Propuesta libre «✍️ La teva proposta»** (rama `feat/resposta-oberta`): la IA genera una opción nueva con el formato de la biblioteca, el código la verifica (escala, viabilidad, etiquetas de `content/actuacions.json`) y se juega por el árbol como las demás. Invalidación (ofensiva, manipulación, delegación, fuera de tema) con pop-up y bloqueo por situación controlado en el backend, prefiltro de delegación, caché, límite de peticiones y `npm run provar -- --lliure`. Detalles en `docs/DECISIONS.md` (punto 2) y `docs/IA.md` (sección 7).
- **Català correcto en las opiniones**: regla y 3.er ejemplo en `content/prompts/reaccions.md`, temperatura 0,5 y verificación ortográfica con Hunspell (`backend/src/ai/ortografia.ts`) con un reintento. Detalles en `docs/IA.md` (sección 8). Dependencias nuevas en el backend: hace falta `npm run setup`.

## Archivos y carpetas que toco

- `backend/`
- `frontend/`
- `content/profiles.json`, `content/indicators.json`, `content/arbre.json`, `content/prompts/`
- `.gitignore`, `package.json` de la raíz, `scripts/`
- `docs/PLAN.md`, `docs/IA.md`

## Necesito de otros

- **Kiara**: sigue con la IA. Está todo en [`docs/IA.md`](../IA.md); lo primero es probarla con una clave real (sección 6).
- **Eloi**: en `hackeps_50_situacions.json`, de 750 impactos por perfil, 498 son positivos y solo 61 negativos. ¿Los equilibramos para que cada decisión tenga ganadores y perdedores? Por ahora el juego no usa esos impactos ni las consecuencias (está ⏳ en `DECISIONS.md`).
- **Todo el equipo**:
  - ¿Qué proveedor de IA usamos y quién tiene la clave? Hasta entonces, el juego responde con la reserva.
  - Para que salga cualquiera de las 50 situaciones, cada una necesita su ficha en `content/arbre.json`. Ahora hay 5. ¿Las repartimos?
