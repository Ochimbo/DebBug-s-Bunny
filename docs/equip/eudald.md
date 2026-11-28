# Eudald

## En curso

- **Fase 0 del plan** ([`docs/PLAN.md`](../PLAN.md)): esqueleto del backend (Node + Express + TypeScript) y de la app (Expo, React Native + TypeScript), conectados. Demo: el móvil con Expo Go muestra los 5 perfiles que sirve el backend.

## Hecho

- Plan de implementación por fases en [`docs/PLAN.md`](../PLAN.md) (en catalán): mecánica, uso de la IA, calibración de perfiles, fases y qué se puede recortar.

## Archivos y carpetas que toco

- `backend/` (se elimina el esqueleto Python/FastAPI y se sustituye por Node + Express + TS)
- `frontend/` (app Expo)
- `content/profiles.json`, `content/indicators.json`, `content/scenarios/` (solo estructura en la fase 0)
- `.gitignore`, `package.json` de la raíz
- `docs/PLAN.md`

## Necesito de otros

- **Kiara**: el `README.md` todavía describe FastAPI y Python. Cuando acabe la fase 0 habrá que cambiar el stack y el apartado «Com arrencar-ho» (Node 20+, Expo Go, `EXPO_PUBLIC_API_URL`). No lo toco porque el README es tuyo.
- **Todo el equipo**: ¿qué proveedor de IA usamos y quién tiene la clave? Hace falta para la fase 1.
