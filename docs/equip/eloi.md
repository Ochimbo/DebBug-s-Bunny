# Eloi

## En curso

*Nada ahora mismo.*

## Hecho

* Biblioteca de situaciones `content/hackeps_50_situacions.json`: 50 situaciones con 3 opciones cada una, con impacto por perfil y consecuencia escrita (commits `b0a8973` y `2f0bcbd`).
* Añadido a la Carme el pelo castaño de su retrato en la animación de la plaza (`frontend/src/components/FonsPlaca.tsx`).
* Recalibrados 29 impactos base y varias reglas del árbol. Ajustado el peso de la economía de Núria y Arnau y revisado el alcance de los indicadores. Comprobadas las 150 opciones con el motor y superados `npm test` y `npm run typecheck`.
* Entorno arrancado y probado: backend activo en el puerto 3001, app Expo activa en el puerto 8081 y salud de la API verificada.
* Ampliado `content/arbre.json` de 5 a 50 situaciones con impactos para las 135 opciones añadidas, reglas de contexto y 27 consecuencias diferidas nuevas. Actualizadas las pruebas del catálogo y del mandato en `backend/test/`.
* Añadido `npm run provar -- --opcions 2` para comparar desde el terminal los efectos de A, B y C al inicio de una partida. Con `--ia` también se muestran las reacciones del proveedor configurado.
* Añadido «Crea el teu veí» en la pantalla de personajes. El asistente genera una ficha validada con la IA y permite guardar, recuperar, editar y eliminar un perfil local. El perfil opcional se incorpora al mandato, al cálculo de satisfacción y convivencia y al resumen con contrafactuales. Implementado en `frontend/src/screens/VeiPersonalitzatScreen.tsx`, `backend/src/{content,ai}/veiPersonalitzat.ts` y `backend/src/partida.ts`. Probados dos mandatos completos en Expo web y la generación y un turno con el proveedor configurado.
* Integrats els canvis del veí personalitzat amb el disseny responsiu de `main`; adaptat el test del veí a Vitest. Verificats `npm test` i `npm run typecheck`.
* Integración de las pruebas de calibración y triggers en `backend/test/arbre.test.ts`.

## Archivos y carpetas que toco

- `backend/src/ai/`, `backend/src/content/`, `backend/src/app.ts`, `backend/src/partida.ts`, `backend/src/runtime.ts`, `backend/test/app.test.ts`
- `content/prompts/`
- `frontend/src/api/`, `frontend/src/components/`, `frontend/src/game/`, `frontend/src/screens/`
- `docs/equip/eloi.md`

## Necesito de otros

*Nada.*
