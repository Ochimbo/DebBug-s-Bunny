# 🐰 DebBug's Bunny — Convivència en joc

> Projecte de l'equip **DebBug's Bunny** per a la **HackEPS 2026** (10a edició, Lleida)
> Repte de **La Paeria**: *Convivència en joc*, en el marc del Pacte per la Convivència i el Civisme de Lleida.

Una experiència digital interactiva on la persona usuària pren decisions sobre l'ús compartit de l'espai públic i veu com cada decisió afecta de manera diferent veïns, joves, comerciants, gent gran i persones amb mobilitat reduïda.

---

## 🎯 El repte

La ciutat és un espai compartit per persones amb necessitats, interessos i percepcions diferents. Una mateixa decisió pot beneficiar unes persones i perjudicar-ne d'altres.

L'objectiu és **reflexionar, aprendre i conscienciar** sobre convivència i civisme mitjançant mecàniques de joc.

## 🕹️ Com funciona

1. **Situació**: es presenta un conflicte real de l'espai públic (p. ex. música a la plaça a la nit, una terrassa que ocupa la vorera).
2. **Decisió**: la persona usuària tria una de les 3 opcions de la situació.
3. **Conseqüències**: l'arbre de decisions calcula com afecta els indicadors (descans, accessibilitat, economia, vida social, espai cuidat) segons el context, és a dir, les decisions anteriors i com està el barri. La IA explica què passa a la plaça i cada perfil hi reacciona amb la seva veu. Algunes decisions porten una situació nova uns torns més tard.
4. **Convivència**: el codi calcula la satisfacció de cada perfil i la convivència, que baixa si algú queda molt enrere.
5. **Final**: el camí de la partida com un arbre, amb què hauria passat si haguessis triat una altra opció.

## ✅ Requisits de la demo

| Requisit | Com el cobrim |
| --- | --- |
| Mínim 2 situacions | Biblioteca de 50 situacions en 10 categories ([`content/hackeps_50_situacions.json`](content/hackeps_50_situacions.json)); cada partida en juga 4 a l'atzar d'entre les que tenen fitxa a l'arbre ([`content/arbre.json`](content/arbre.json)) |
| Mínim 3 perfils | 5 perfils: veïna, jove, comerciant, persona gran i persona amb mobilitat reduïda ([`content/profiles.json`](content/profiles.json)) |
| Decisions de l'usuari | 3 opcions per situació |
| Conseqüències diferenciades | Satisfacció per perfil i 5 indicadors, calculats pel motor ([`backend/src/engine/`](backend/src/engine/)) |
| Ús real de la IA | Interpreta cada decisió, explica què passa a la plaça i dona veu als perfils (vegeu a sota) |

## 🤖 Ús de la intel·ligència artificial

La IA no és decorativa: forma part del bucle de joc.

- **Interpreta la decisió**: llegeix l'opció triada en el seu context, amb els impactes que ha decidit l'arbre i el motiu de les regles que s'han activat, i decideix un matís per perfil (ajust −1, 0 o +1).
- **Enllaça les decisions**: quan una decisió antiga porta una situació nova, n'escriu la introducció.
- **Simula els perfils**: cada personatge "respon" amb la seva veu i els seus arguments, a partir de la seva fitxa.
- **El codi mana sobre els números**: la sortida de la IA es valida i es limita, i les fórmules de satisfacció i convivència són fixes. Així els números són coherents encara que la IA s'equivoqui.

El prompt és a [`content/prompts/reaccions.md`](content/prompts/reaccions.md). Si la IA falla o triga més de 12 s, el joc fa servir una **resposta de reserva** i ho indica a la pantalla, perquè la demo funcioni sense connexió.

Com funciona la capa d'IA, com provar-la i què hi falta: [`docs/IA.md`](docs/IA.md).

## 🏗️ Arquitectura

```text
app Expo (mòbil i web)  ──►  backend Node + Express  ──►  IA (Anthropic o API compatible amb OpenAI)
                                   │
                                   └──►  content/ (perfils, indicadors, situacions i prompts en JSON/MD)
```

- **App** ([`frontend/`](frontend/)): Expo (React Native + TypeScript). Es prova amb Expo Go al mòbil o amb Expo web a l'ordinador. Pantalles de perfils, situació i reaccions.
- **Backend** ([`backend/`](backend/)): Node + Express + TypeScript, sense base de dades. Rutes `GET /api/health`, `GET /api/game` i `POST /api/decision`; motor d'indicadors i capa d'IA amb reserva.
- **Contingut** ([`content/`](content/)): editable sense tocar codi i validat pel backend en arrencar.

## 📁 Estructura del repositori

```text
├── frontend/                 # app Expo
│   └── src/
│       ├── screens/          # perfils, situació, reaccions
│       ├── components/       # targetes, indicadors, botons
│       ├── game/             # estat de la partida
│       └── api/              # crides al backend
├── backend/
│   └── src/
│       ├── engine/           # impactes → indicadors, satisfacció i convivència
│       ├── ai/               # proveïdor d'IA, prompt, validació i reserva
│       ├── content/          # lectura i validació de content/ i conversor de la biblioteca
│       ├── scripts/          # npm run provar
│       ├── decision.ts       # nucli: IA + motor per a cada decisió
│       └── app.ts            # rutes de l'API
├── content/
│   ├── profiles.json         # els 5 perfils
│   ├── indicators.json       # els indicadors
│   ├── hackeps_50_situacions.json  # biblioteca de situacions
│   ├── arbre.json            # impactes segons el context, diferits i mandat
│   └── prompts/              # prompts de la IA
└── docs/                     # pla, decisions, IA, estat de l'equip i el PDF del repte
```

## 🚀 Com arrencar-ho

**Requisits**: Node.js 20.12+ i l'app **Expo Go** al mòbil (a la mateixa wifi que l'ordinador). L'app fa servir l'**SDK 58 d'Expo**: l'Expo Go del mòbil ha de ser compatible amb aquesta versió.

```bash
# 0. Una sola vegada (i quan algú canviï dependències): instal·la-ho tot
npm run setup            # backend i app amb les versions exactes, i crea backend/.env si no hi és

# 1. Backend (terminal 1)
npm run dev:backend      # port 3001; la IA es configura a backend/.env (sense clau, respostes de reserva)

# 2. App (terminal 2)
npm run dev:app          # escaneja el QR amb Expo Go, o prem "w" per obrir-la al navegador
```

Les dependències són als `package.json` de `backend/` i `frontend/`, amb les versions exactes als `package-lock.json` (l'equivalent del `requirements.txt` de Python). `npm run setup` les instal·la totes amb `npm ci`.

Des de l'arrel també es pot fer `npm run dev:backend`, `npm run dev:app`, `npm test` i `npm run typecheck`. Per provar la IA sense l'app: `npm run provar -- situacio-2 "Mantenir l'horari actual"`. Més detalls (i què fer si el mòbil no arriba al backend) a la secció 7 de [`docs/PLAN.md`](docs/PLAN.md).

## 📱 APK Android

L'APK inclou l'app i conserva les funcionalitats que necessiten el backend i la IA; per això cal internet i un backend públic. El pla gratuït de Render pot adormir el servei: la primera càrrega després d'inactivitat pot trigar fins a un minut.

1. Puja aquests canvis a GitHub i, a Render, crea un desplegament des del Blueprint [`render.yaml`](render.yaml). Introdueix-hi la configuració i les claus de la IA directament a Render; no les copiïs al repositori ni a l'APK. El `.dockerignore` exclou els fitxers `.env` del context de construcció.
2. Quan Render mostri la URL HTTPS del servei, afegeix-la a la configuració del repositori GitHub com a variable `EXPO_PUBLIC_API_URL` (no és un secret).
3. A GitHub, obre **Actions → Exportar APK Android → Run workflow**. Descarrega l'artefacte `la-placa-apk` quan acabi la compilació.
4. Instal·la `app-release.apk` al mòbil Android. Si cal, autoritza la instal·lació des del navegador o gestor de fitxers.

## ✍️ Afegir contingut

- **Nova situació**: afegeix-la a `content/hackeps_50_situacions.json`, amb la categoria, el context, 3 opcions i l'impacte de cada opció per perfil (`veina`, `jove`, `comerciant`, `gran`, `mobilitatReduida`).
- **Que una situació pugui sortir a la partida**: dona-li fitxa a `content/arbre.json` (impactes base, regles, etiquetes i diferits de cada opció) i afegeix-la a `mandat.situacions`. Les condicions són JSON estructurat; vegeu [`docs/DECISIONS.md`](docs/DECISIONS.md), punt 3.
- **Canviar un perfil**: edita'l a `content/profiles.json`.
- **Canviar el comportament de la IA**: edita `content/prompts/reaccions.md`.

Abans de programar, llegiu [`docs/DECISIONS.md`](docs/DECISIONS.md) (què s'ha decidit) i [`docs/equip/`](docs/equip/) (què està fent cadascú).

## 👥 Equip — DebBug's Bunny

| Nom | Rol |
| --- | --- |
| Ferran | Backend |
| Eloi | Disseny del joc |
| Eudald | Backend i IA |
| Kiara | Frontend i disseny visual |

Què fa cadascú, a [`docs/equip/`](docs/equip/).

---

HackEPS 2026 · Repte de La Paeria · Lleida
