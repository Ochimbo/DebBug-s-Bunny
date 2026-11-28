# Instrucciones para asistentes de IA

Este repositorio es de un equipo de cuatro personas (Ferran, Eloi, Eudald y Kiara) que trabajan a la vez, cada una con su propia IA.

## Antes de implementar cualquier cosa

1. Haz `git pull`. Si han cambiado dependencias (algún `package.json` o `package-lock.json`), ejecuta `npm run setup` desde la raíz.
2. Lee todos los archivos de [`docs/equip/`](docs/equip/). Ahí cada persona apunta lo que tiene en curso y lo que ya está hecho.
3. Lee [`docs/DECISIONS.md`](docs/DECISIONS.md): son las decisiones del equipo sobre el juego. Si contradicen [`docs/PLAN.md`](docs/PLAN.md), manda `DECISIONS.md`. No implementes nada marcado como ⏳ pendiente sin preguntar.
4. Si vas a tocar la IA (`backend/src/ai/` o `content/prompts/`), lee [`docs/IA.md`](docs/IA.md).
5. Si lo que te piden ya está hecho o en curso por otra persona, **no lo dupliques**: avisa a quien te lo pidió y propón reutilizarlo o coordinarse.

## Mientras implementas

- Pregunta a la persona con quien trabajas cuál es su nombre si no lo sabes, y actualiza **solo su archivo** en `docs/equip/`:
  - al empezar, en "En curso", con los archivos que vas a tocar;
  - al terminar, en "Hecho".
- No edites el archivo de otra persona del equipo.
- No toques archivos que otra persona tenga en "En curso" sin que lo hayáis hablado.
- En `content/arbre.json`, las condiciones son JSON estructurado. Nunca evalúes texto como código (`eval`, `new Function`).
- Antes de subir, pasa `npm test` y `npm run typecheck` desde la raíz.

## Commits

- Formato: `[ETIQUETA] HackEPS: frase en infinitivo y en minúscula`, con etiquetas `IMP`, `FIX`, `REF` o `UPD`. La descripción va en castellano y explica qué cambia y por qué.
- No añadas líneas `Co-Authored-By` ni ninguna atribución a la IA.
- No subas nunca el `.env`.
