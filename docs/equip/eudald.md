# Eudald

## En curso

*Nada ahora mismo.* Siguiente: fase 1 del plan (una situación jugable de principio a fin con IA real), en cuanto sepamos qué proveedor de IA usamos.

## Hecho

- Plan de implementación por fases en [`docs/PLAN.md`](../PLAN.md) (en catalán): mecánica, uso de la IA, calibración de perfiles, fases, qué se puede recortar y cómo arrancar en local.
- **Fase 0**: esqueleto conectado.
  - `backend/`: Node + Express + TypeScript (sustituye al esqueleto Python/FastAPI). `GET /api/health` y `GET /api/game`; lee y valida `content/` con zod al arrancar y escucha en `0.0.0.0` para que llegue el móvil. 17 tests con vitest (`npm test`).
  - `frontend/`: app Expo (SDK 58, React Native + TypeScript), sin código nativo. Muestra los 5 perfiles que sirve el backend; la URL va en `EXPO_PUBLIC_API_URL` (`frontend/.env`). Funciona con Expo Go y con Expo web.
  - `content/profiles.json`: 5 fichas (veïna, jove, comerciant, persona gran, mobilitat reduïda) con necesidades, molestias, horarios y pesos por indicador. `content/indicators.json`: los 4 indicadores.
  - La app encuentra el backend sola: usa la IP con la que Expo Go se conecta al portátil (o `localhost` en la web), así que sigue funcionando al cambiar de wifi. `EXPO_PUBLIC_API_URL` ahora es opcional (solo para el modo túnel o para forzar otra dirección). Lógica en `frontend/src/api/resolveApiUrl.ts`, con 9 tests (`npm test` en `frontend/`).
  - `package.json` de la raíz con atajos (`dev:backend`, `dev:app`, `test`, `typecheck`) y `.gitignore` actualizado.

## Archivos y carpetas que toco

- `backend/`
- `frontend/`
- `content/profiles.json`, `content/indicators.json`, `content/scenarios/`
- `.gitignore`, `package.json` de la raíz
- `docs/PLAN.md`

## Necesito de otros

- **Kiara**: el `README.md` todavía describe FastAPI y Python. Habría que cambiar el stack y el apartado «Com arrencar-ho»; las instrucciones nuevas están en la sección 7 de [`docs/PLAN.md`](../PLAN.md). No lo toco porque el README es tuyo.
- **Todo el equipo**: ¿qué proveedor de IA usamos y quién tiene la clave? Hace falta para la fase 1.
