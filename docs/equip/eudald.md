# Eudald

## En curso

- **Usar la biblioteca de situaciones** (`content/hackeps_50_situacions.json`, que no modifico): el backend la lee con un conversor, `content/partida.json` (nuevo) dice qué situaciones se juegan, `POST /api/decision` acepta `opcioId` y la app muestra las opciones en lugar del texto libre.
  - Archivos: `backend/src/content/`, `backend/src/app.ts`, `backend/test/`, `content/partida.json`, `content/scenarios/` (se retira), `frontend/src/` (`api/`, `game/`, `screens/SituacioScreen.tsx`).

## Hecho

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
  - Situación: opciones (si la situación las tiene) o propuesta libre de 280 caracteres como máximo. Se puede apagar con `PERMET_TEXT_LLIURE` en `game/config.ts`.
  - Reacciones: qué pasa en la plaza, una tarjeta por personaje con la opinión y el cambio de satisfacción, los indicadores y la convivencia antes y después, y avisos de «Resposta de reserva» y de propuesta no válida. Los cambios llevan signo y flecha, no solo color.
  - El flujo es un reducer puro (`game/flow.ts`) con tests; `postDecision` espera hasta 35 s para que quepan la IA y el reintento.
  - Backend: un JSON mal formado ahora da 400 (antes 500) y los errores de validación llegan como texto limpio.

## Archivos y carpetas que toco

- `backend/`
- `frontend/`
- `content/profiles.json`, `content/indicators.json`, `content/scenarios/`, `content/prompts/`
- `.gitignore`, `package.json` de la raíz
- `docs/PLAN.md`

## Necesito de otros

- **Kiara**: el `README.md` todavía describe FastAPI y Python. Habría que cambiar el stack y el apartado «Com arrencar-ho»; las instrucciones nuevas están en la sección 7 de [`docs/PLAN.md`](../PLAN.md). No lo toco porque el README es tuyo.
- **Todo el equipo**:
  - ¿Qué proveedor de IA usamos y quién tiene la clave? Hasta entonces, el juego responde con la reserva.
  - El prototipo no sigue todo [`docs/DECISIONS.md`](../DECISIONS.md): tiene texto libre, 5 indicadores en lugar de 3, y la satisfacción y la convivencia van de 0 a 100 con otras fórmulas. Hay que decidir con qué nos quedamos.
