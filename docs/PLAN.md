# Pla d'implementació — «La Plaça»

HackEPS 2026 · Repte de La Paeria: *Convivència en joc*.
Requisits mínims de la demo (del PDF del repte): 2 situacions, 3+ perfils, decisions de l'usuari,
conseqüències diferenciades per perfil o indicador, ús real d'IA.

> ⚠️ **Aquest pla és anterior a algunes decisions de l'equip.** On no coincideixin, mana
> [`DECISIONS.md`](DECISIONS.md): **no hi ha proposta lliure** (només opcions predefinides), les situacions
> surten de la biblioteca `content/hackeps_50_situacions.json` (50 situacions en 10 categories), hi ha
> 5 indicadors més la convivència, i s'afegirà un pressupost amb cost per opció.

## 1. Què fem

- **Bucle de joc**: situació → l'usuari tria una de les 3 opcions → els 5 perfils
  reaccionen amb la seva veu → canvien els indicadors → situació següent → el mediador IA analitza la partida.
- **Situacions**: biblioteca `content/hackeps_50_situacions.json` (50 situacions, 10 categories);
  `content/partida.json` diu quines es juguen.
- **Perfils (5)**: veïna, jove, comerciant, persona gran, persona amb mobilitat reduïda.
- **Indicadors (0–100, inici 50)**: descans, accessibilitat, economia, convivència.
- **App**: Expo (React Native + TypeScript) a `frontend/`, provada amb Expo Go al mòbil i amb Expo web a
  l'ordinador. Sense codi natiu ni Android SDK. URL del backend a `EXPO_PUBLIC_API_URL`.
- **Backend**: Node + Express + TypeScript a `backend/`. Sense estat, sense BD, sense login.
- **Contingut**: JSON i prompts `.md` a `content/`, validats pel backend en arrencar.
- **Interfície**: en català, pensada per a mòbil primer.

## 2. Decisions de disseny

### 2.1 IA: el codi mana, la IA ajusta

| Què | Qui ho decideix |
| --- | --- |
| Impactes sobre descans, accessibilitat, economia | IA, valor discret −2…+2 per indicador. En opcions predefinides, limitat a ±1 de l'impacte de referència del JSON. |
| Punts a l'indicador | Codi: impacte × 5, indicador limitat a 0–100. |
| **Satisfacció base** de cada perfil | **Codi**: Σ (pes de sensibilitat del perfil × impacte), arrodonit i limitat a −3…+3. |
| Satisfacció final | Base + **ajust de la IA de −1, 0 o +1**, amb justificació obligatòria; limitada a −3…+3. |
| Text de la reacció | IA, en la veu del perfil, coherent amb la satisfacció final. |
| **Convivència** | **Codi**: puja amb la satisfacció mitjana i es penalitza si algun perfil queda a −3 o si la diferència entre perfils és gran. La IA no la toca. |

Les constants exactes (normalització de la suma, penalitzacions) es fixen a la fase 1 amb tests i
es calibren amb `npm run eval`.

### 2.2 Fitxa de perfil (`content/profiles.json`)

Cada perfil té: `id`, `nom`, `emoji`, `descripcio`, `necessitats[]`, `molesties[]`, `horaris`,
`toDeVeu` i `pesos` (sensibilitat −2…+2 per a `descans`, `accessibilitat`, `economia`).
Un pes negatiu vol dir que aquell perfil hi perd quan l'indicador puja (p. ex. el jove amb el descans:
més descans nocturn implica menys vida a la plaça).

### 2.3 Calibratge

- `content/calibration/exemples.json`: decisions concretes amb, per perfil, la satisfacció i la
  reacció esperades (més els impactes esperats).
- El prompt de reaccions n'inclou uns quants com a exemples (few-shot).
- `npm run eval` (backend): passa tots els exemples per la IA real i mostra una taula de diferències
  (impactes i satisfacció per perfil, error mitjà, casos amb |diferència| ≥ 2) i el text generat al costat
  de l'esperat.

### 2.4 Proveïdor d'IA intercanviable

- Interfície `LlmProvider` (prompt de sistema + missatge → text JSON).
- Adaptadors: el proveïdor triat per l'equip *(pendent de confirmar)* i, si sobra temps, un
  adaptador compatible amb l'API d'OpenAI (OpenAI, Groq, OpenRouter, Mistral, Ollama).
- Configuració a `backend/.env`: `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_BASE_URL`,
  `AI_TIMEOUT_MS`, `AI_MODE=reserva` (força les respostes de reserva, per assajar o si cau la Wi‑Fi).
- Una sola crida per decisió per als 5 perfils; una crida per al mediador final.
- Validació amb `zod` → si falla, 1 reintent amb l'error → si torna a fallar, resposta de reserva.
- Cada resposta porta `source: "ia" | "reserva"` i l'app ho mostra.

### 2.5 Seguretat

- La clau només a `backend/.env` (ignorat per git); `backend/.env.example` sense valors.
- Sortida de la IA sempre validada; impactes i ajustos sempre limitats pel codi.
- Límit de peticions a `/api/*`; CORS només per als orígens configurats (Expo web).

### 2.6 API

| Mètode | Ruta | Entrada | Sortida |
| --- | --- | --- | --- |
| GET | `/api/health` | — | `ok`, mode IA |
| GET | `/api/game` | — | perfils, indicadors, situacions |
| POST | `/api/decision` | `situacioId`, `opcioId`, estat, historial | reaccions, impactes, indicadors nous, `source` |
| POST | `/api/summary` | historial i estat final | anàlisi del mediador, `source` |

## 3. Fases

### Fase 0 — Esquelet i connexió

1. Esborrar el backend Python; moure `.env.example` a `backend/.env.example`; ampliar `.gitignore`.
2. Backend Express + TS: `/api/health`, `/api/game` (llegeix i valida `content/` amb `zod`), CORS
   configurable, escolta a `0.0.0.0` perquè el mòbil hi arribi per la xarxa local.
3. `content/profiles.json` amb les 5 fitxes completes; `content/indicators.json`.
4. App Expo (plantilla `blank-typescript`) que llegeix `EXPO_PUBLIC_API_URL` i mostra els 5 perfils
   amb estats de càrrega i d'error.
5. Tests (vitest) de la càrrega de contingut i de les rutes.

**Demo**: el mòbil amb Expo Go mostra els 5 perfils servits pel backend.

### Fase 1 — Una situació de cap a cap amb IA real

1. Contingut complet de `soroll-placa`: context, 3 opcions, impactes de referència, reaccions de reserva.
2. Motor (`backend/src/engine/`): impactes → indicadors, satisfacció base per pesos, ajust ±1, convivència.
   Tests unitaris.
3. Capa d'IA (`backend/src/ai/`): proveïdor, prompt `content/prompts/reaccions.md`, esquemes, reintent,
   reserva.
4. `content/calibration/exemples.json` (primers exemples) + `npm run eval`.
5. `POST /api/decision`.
6. Pantalles: Situació (targetes d'opció), Reaccions (targeta per perfil, indicadors amb
   número i fletxa, insígnia «Resposta de reserva», estat de càrrega).

**Demo**: triar una opció o escriure'n una → 5 reaccions reals en català → indicadors que canvien;
sense clau → resposta de reserva identificada.

### Fase 2 — Segona situació i mediador (completa els mínims)

1. Contingut de `terrassa-vorera` + exemples de calibratge.
2. Flux entre situacions; l'historial s'envia a la IA (la situació 2 pot recordar la 1).
3. `POST /api/summary` + prompt `mediador.md` + reserva.
4. Pantalla de resum: indicadors finals, satisfacció per perfil, anàlisi del mediador, tornar a jugar.

### Fase 3 — Preparar la demo

- Repàs mòbil i web, accessibilitat (contrast, etiquetes d'accessibilitat, no dependre només del color).
- Límit de peticions, límit de text, assaig amb `AI_MODE=reserva`, guió de demo, README actualitzat.
- Tests de la capa d'IA amb un proveïdor fals (JSON invàlid → reintent → reserva).

### Fase 4 — Extres si sobra temps

- La IA varia el context (hora, barri, festa major).
- Perfil extra: dona que travessa la plaça de nit (perspectiva de gènere, citada al repte).
- Segon adaptador de proveïdor; desplegament; il·lustracions i animacions.

## 4. Què es pot retallar (de primer a últim)

1. Extres de la fase 4.
2. Animacions i il·lustracions (n'hi ha prou amb emojis).
3. Segon adaptador de proveïdor.
4. Límit de peticions i guió de demo.
5. `npm run eval` → revisió manual dels exemples (el fitxer d'exemples es manté per al prompt).
6. Reintent quan el JSON és invàlid → directament reserva.
7. Historial entre situacions.

**No es retalla**: 2 situacions, 5 perfils, decisió, conseqüències per perfil, IA real, resposta de reserva.

## 5. Riscos

| Risc | Prob. | Mitigació |
| --- | --- | --- |
| La Wi‑Fi de l'esdeveniment aïlla els dispositius (el mòbil no veu el portàtil) | Mitjana | Compartir connexió des del mòbil al portàtil, o túnel per al backend; Expo web com a pla B |
| Versió d'Expo Go diferent de la SDK del projecte | Baixa | Projecte creat amb la SDK més recent (la que porta Expo Go de la botiga) |
| Latència de la IA a l'escenari | Alta | Una crida per decisió, temps límit, estat de càrrega, reserva |
| JSON invàlid o català fluix | Mitjana | `zod`, reintent, exemples few-shot, `npm run eval` |
| Prompt injection o text ofensiu | Mitjana | Delimitadors, límit de longitud, indicador de validesa, sortida validada |
| Números desequilibrats | Mitjana | Impactes de referència amb costos, pesos per perfil, calibratge |
| Filtrar la clau | Baixa | Només al backend, `.env` ignorat |

## 6. Tests

Durant la hackató es cobreix el nucli: càrrega i validació de contingut, rutes, motor d'indicadors i
satisfacció, i el flux de reserva de la IA. No es persegueix el 80 % de cobertura a l'app.

## 7. Arrencar en local (fase 0)

Requisits: Node 20.12+ i l'app **Expo Go** al mòbil (mateixa xarxa Wi‑Fi que el portàtil).

```bash
# 1. Backend (terminal 1)
cd backend
npm install
cp .env.example .env          # la clau de la IA s'hi posarà a la fase 1
npm run dev                   # escolta al port 3001 i mostra la IP del portàtil

# 2. App (terminal 2)
cd frontend
npm install
npx expo start                # escaneja el QR amb Expo Go, o prem "w" per obrir-la al navegador
```

L'app troba el backend sola: agafa la IP amb què Expo Go s'ha connectat al portàtil i hi posa el
port 3001 (a la versió web, `localhost:3001`). Per això continua funcionant si canvies de Wi‑Fi.
`EXPO_PUBLIC_API_URL` a `frontend/.env` és **opcional**: només cal per forçar una altra adreça, per
exemple en mode túnel (`--tunnel`), que no exposa el backend. Si la canvies, reinicia amb `npx expo start -c`.

Des de l'arrel també es pot fer `npm run dev:backend`, `npm run dev:app`, `npm test` i `npm run typecheck`.

Si el mòbil no arriba al backend: comprova que el portàtil i el mòbil són a la mateixa xarxa, que el
tallafoc deixa passar el port 3001 (`sudo ufw allow 3001/tcp`), i prova `http://<IP>:3001/api/health`
al navegador del mòbil.

## 8. Pendent de confirmar

- Proveïdor d'IA i model concret (necessari per a la fase 1).
