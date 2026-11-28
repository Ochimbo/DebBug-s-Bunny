# Kiara

## En curso

- **Frontend**, en la rama `kiara/frontend`. Pendiente de repartir las pantallas con Eudald, que también tiene `frontend/src/` en curso por el árbol de decisiones.

## Hecho

- Estructura inicial de carpetas del repositorio (`frontend/`, `backend/`, `content/`, `docs/`).
- `README.md` del proyecto, en catalán.
- Carpeta `docs/equip/` para coordinar al equipo, y `AGENTS.md` / `CLAUDE.md` para que las IAs la lean antes de programar.
- [`docs/DECISIONS.md`](../DECISIONS.md): decisiones del equipo sobre el juego (rondas, papel de la IA, fórmulas, costes) y qué cambia respecto a `PLAN.md`. `AGENTS.md` pide leerlo antes de implementar.
- Puesta al día de la documentación con el código actual: `DECISIONS.md` (sin texto libre, biblioteca de situaciones, identificadores de perfil, fórmulas de Eudald), `README.md` (stack Expo + Express) y un aviso en `PLAN.md`. Identificadores de perfil de `hackeps_50_situacions.json` cambiados a los de `profiles.json` (`gran`, `mobilitatReduida`).
- **Primera prueba con una IA real: Google Gemini** (`gemini-flash-lite-latest`, plan gratuito).
  - Funciona: unos 5 s por decisión, buen catalán y voces de los perfiles reconocibles.
  - Configuración en `backend/.env`: `AI_PROVIDER=openai`, `AI_MODEL=gemini-flash-lite-latest` y `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`. **El equipo usa mi clave**: la paso por mensaje privado y nunca se sube al repo.
  - Para calibrar:
    - mantener las cosas como están deja todos los ajustes a 0, aunque los perfiles opinen distinto;
    - una sola decisión puede mover ±30 la satisfacción y bajar la convivencia de 50 a 25;
    - a veces el motivo dice «no le afecta» y aun así el perfil pierde puntos, por sus pesos.

## Archivos y carpetas que toco

- `README.md`
- `docs/`
- `frontend/` (en la rama `kiara/frontend`)

## Necesito de otros

- **Eudald**: repartir el frontend para no pisarnos. Propuesta: tú la lógica y los datos de las pantallas del árbol (`frontend/src/api/`, `frontend/src/game/`); yo el diseño visual, los componentes, la pantalla de inicio y la accesibilidad.
- **Todo el equipo**: validar las propuestas 💡 de `DECISIONS.md`.
