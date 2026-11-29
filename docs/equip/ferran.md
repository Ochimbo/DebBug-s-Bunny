# Ferran

## En curso

*Nada ahora mismo.*

## Hecho

- Preparada la infraestructura mòbil: Blueprint de Render (`Dockerfile`, `.dockerignore`, `render.yaml`), identificador Android a `frontend/app.json`, espera per a l’arrencada en fred a `frontend/src/api/client.ts` i workflow `Exportar APK Android` a `.github/workflows/build-apk.yml`. Documentat el procés al `README.md`; no s’hi inclou cap clau.
- Backend desplegat a Render i APK Android de release compilat i verificat per a instal·lació directa. El fitxer `app-release.apk` s’ha adjuntat a aquesta sessió; compilació `46244247683`.
- Retirada del comentari d’aproximacions a la pantalla final del camí (`frontend/src/screens/CamiScreen.tsx`).
- Perfils amb els pesos reequilibrats i petits canvis a les necessitats i molèsties (`content/profiles.json`, commit `675dabc`).
- Correcció de la càrrega de la IA: `backend/src/runtime.ts` ignora les variables de `backend/.env` que estan buides, perquè no tapin la configuració (commit `1946d37`).
- Triggers de situacions: definicions a `content/situacions_triggers.json`, validació i càrrega al backend, activació de la situació següent amb l’estat posterior a cada decisió, i proves de no-repetició i dades invàlides. L’exemple planteja finançar una novetat quan baixa l’indicador d’economia, sense definir costos municipals.
- Situació 52, «Una festa per celebrar la convivència»: s’activa quan la convivència supera 75 i ofereix tres formats amb efectes diferents sobre la convivència resultant, l’economia local i l’espai cuidat.
- Correcció del trigger de la festa: ara les situacions activades que queden pendents al quart torn poden allargar el mandat, i l’API accepta l’historial ampliat incloent-hi les situacions ajornades possibles. Afegida una prova d’API que reprodueix l’activació real amb convivència superior al llindar.
- Recarregat el backend després de canviar el llindar del trigger a 75; actualitzades les proves i la documentació, incloent-hi la comprovació que la festa no s’activa entre 60 i 75.

## Archivos y carpetas que toco

- `backend/src/content/`
- `backend/src/engine/arbre.ts`
- `backend/src/partida.ts`
- `backend/src/runtime.ts`
- `backend/test/app.test.ts`
- `backend/test/arbre.test.ts`
- `backend/test/content.test.ts`
- `content/arbre.json`
- `content/situacions_triggers.json`
- `docs/DECISIONS.md`

## Necesito de otros

*Nada.*
