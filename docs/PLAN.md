# Pla d'implementació — «La Plaça»

HackEPS 2026 · Repte de La Paeria: *Convivència en joc*.
Requisits mínims de la demo (del PDF del repte): 2 situacions, 3+ perfils, decisions de l'usuari,
conseqüències diferenciades per perfil o indicador, ús real d'IA.

> Les decisions del joc són a [`DECISIONS.md`](DECISIONS.md): si aquest pla i les decisions no
> coincideixen, manen les decisions. La capa d'IA, amb el que falta, és a [`IA.md`](IA.md).

## 1. Què fem

- **Bucle de joc**: perfils → situació → la persona que juga tria una de les 3 opcions → què passa a la
  plaça i com hi reacciona cada perfil → indicadors i convivència → situació següent.
- **Situacions**: biblioteca de l'Eloi, [`content/hackeps_50_situacions.json`](../content/hackeps_50_situacions.json)
  (50 situacions, 10 categories, 3 opcions cadascuna).
- **Mandat i arbre de decisions** ([`content/arbre.json`](../content/arbre.json), en curs): cada partida són 4 torns
  amb situacions a l'atzar d'entre les que tenen fitxa a l'arbre. L'arbre decideix els impactes segons el context,
  pot portar situacions més endavant (diferits) i al final mostra què hauria passat amb altres decisions
  (contrafactuals). Substitueix `content/partida.json`.
- **No hi ha text lliure**: només les opcions de la biblioteca.
- **Perfils (5)**: veïna, jove, comerciant, persona gran i persona amb mobilitat reduïda
  ([`content/profiles.json`](../content/profiles.json)).
- **Indicadors (0–100, comencen a 50)**: descans, accessibilitat, economia, vida social, espai cuidat i
  convivència, que calcula el codi.
- **App**: Expo (React Native + TypeScript) a `frontend/`, provada amb Expo Go al mòbil i amb Expo web.
- **Backend**: Node + Express + TypeScript a `backend/`, sense estat, sense BD i sense login.
- **Interfície**: en català, pensada primer per a mòbil.

## 2. Disseny

### 2.1 El codi mana sobre els números; la IA, sobre el text i els matisos

| Què | Qui | On |
| --- | --- | --- |
| Situacions i opcions | Biblioteca | `content/hackeps_50_situacions.json` |
| Impacte a cada indicador (−2…+2): base + regles de context, limitat a −2…+2 | Arbre | `content/arbre.json`, `backend/src/engine/arbre.ts` |
| Introducció d'una situació que arriba per una decisió antiga | IA (reserva: la frase `per`) | prompt `content/prompts/introduccio.md` |
| Ajust per perfil (−1, 0, +1) i el seu motiu | IA | `backend/src/ai/` |
| Què passa a la plaça i l'opinió de cada personatge | IA | prompt [`content/prompts/reaccions.md`](../content/prompts/reaccions.md) |
| Punts a cada indicador: impacte × 5, entre 0 i 100 | Codi | `backend/src/engine/` |
| Satisfacció de cada perfil (0–100, comença a 50): Σ(pes × impacte) × 5 + ajust × 5 | Codi | `backend/src/engine/` |
| Convivència: mitjana − ½ desviació típica − 10 per perfil per sota de 25 | Codi | `backend/src/engine/` |
| Si la IA falla o triga més de 12 s | Resposta de reserva (`source: "reserva"`) | `backend/src/ai/reactions.ts` |

Totes les constants són a [`backend/src/engine/constants.ts`](../backend/src/engine/constants.ts).

### 2.2 Fitxa de perfil

`id`, `rol`, `nom`, `edat`, `emoji`, `descripcio`, `necessitats[]`, `molesties[]`, `horaris`, `toDeVeu`,
`pesos` (de 0 a 3 per a cada indicador) i `reaccioReserva` (el que diu quan la IA no respon).

### 2.3 API

| Mètode | Ruta | Entrada | Sortida |
| --- | --- | --- | --- |
| GET | `/api/health` | — | `ok`, mode de la IA, proveïdor i model |
| GET | `/api/game` | — | perfils, indicadors i les situacions de la partida (només el text de cada opció) |
| POST | `/api/decision` | `situacioId`, `opcioId` i, opcionalment, `estat` | interpretació, conseqüència, reaccions, indicadors i convivència abans i després, nou `estat`, `source` |

**En curs (arbre de decisions):** la partida passa a ser `{ llavor, historial }` i el backend la reconstrueix a cada
petició.

| Mètode | Ruta | Entrada | Sortida |
| --- | --- | --- | --- |
| POST | `/api/partida` | `partida` (opcional: si no hi és, en comença una) | la situació que toca (i si ve d'un diferit) |
| POST | `/api/decision` | `partida`, `situacioId`, `opcioId` | com abans + regles activades, partida nova i situació següent |
| POST | `/api/introduccio` | `partida` | introducció de la situació diferida que toca (IA o frase `per`) |
| POST | `/api/resum` | `partida` acabada | camí de la partida i contrafactuals de cada opció no triada |

`POST /api/decision` respon 400 si li arriba una `resposta` escrita (no hi ha text lliure).

### 2.4 Seguretat

- La clau de la IA només és a `backend/.env`, que git ignora. `backend/.env.example` no té valors.
- La sortida de la IA sempre es valida amb zod, i el codi limita els impactes i els ajustos.
- El text de la situació i de l'opció va delimitat dins del prompt i es tracta com a dades.
- CORS només per als orígens configurats (Expo web).

## 3. Fases

### ✅ Fase 0 — Esquelet i connexió

Backend Express amb `/api/health` i `/api/game`, contingut validat amb zod, app Expo que mostra els 5
perfils i troba sola el backend.

### ✅ Fase 1 — Nucli del joc i app jugable

- Motor amb tests (`backend/src/engine/`).
- Capa d'IA (`backend/src/ai/`):
  - proveïdor configurable (`anthropic` o compatible amb OpenAI);
  - un reintent si el JSON no és vàlid;
  - resposta de reserva.
- `POST /api/decision` i `npm run provar`.
- Pantalles de situació (opcions) i de reaccions, amb el flux entre situacions.
- Biblioteca de situacions amb convertidor (`backend/src/content/library.ts`) i `content/partida.json`.

### Fase 2 — Arbre de decisions (en curs)

1. `content/arbre.json`: impactes base, regles de context, etiquetes i diferits per opció; mandat a l'atzar.
2. `backend/src/engine/arbre.ts`: condicions, regles, cua de diferits, reconstrucció de la partida i contrafactuals.
3. API de partida i prompt d'introducció dels diferits.
4. App: «Per què ha passat això» (regles activades) i pantalla final amb el camí com un arbre i els contrafactuals.

### Fase 3 — IA real i mediador

Detall a [`IA.md`](IA.md), secció 6.

1. Provar-ho amb una IA real i ajustar el prompt.
2. ⏳ Decidir si es fan servir els impactes per perfil i les conseqüències de la biblioteca (per exemple, a la reserva).
3. Mediador final: `POST /api/summary`, prompt `mediador.md` i pantalla de resum.
4. Calibratge: exemples esperats i `npm run eval`.

### Fase 4 — Preparar la demo

- Repàs al mòbil i a la web, i accessibilitat.
- Límit de peticions a `POST /api/decision`.
- Assaig amb `AI_MODE=reserva` i guió de la demo.
- ⏳ Costos (pressupost i cost per opció, `DECISIONS.md` punt 6).

### Fase 5 — Extres si sobra temps

- Il·lustracions i animacions.
- Desplegament del backend.

## 4. Què es pot retallar (de primer a últim)

1. Extres de la fase 4.
2. Animacions i il·lustracions (n'hi ha prou amb emojis).
3. `npm run eval` → revisió manual dels exemples.
4. Límit de peticions i guió de la demo.
5. Mediador final → un resum fet pel codi (qui hi ha guanyat i qui hi ha perdut).

**No es retalla**: 2 situacions, 5 perfils, decisió, conseqüències per perfil, IA real i resposta de reserva.

## 5. Riscos

| Risc | Prob. | Mitigació |
| --- | --- | --- |
| La wifi de l'esdeveniment aïlla els dispositius | Mitjana | Compartir connexió des del mòbil, túnel per al backend, Expo web com a pla B |
| Versió d'Expo Go diferent de la SDK del projecte | Mitjana | Fer servir la SDK que porta l'Expo Go de la botiga |
| Latència de la IA a l'escenari | Alta | Una crida per decisió, 12 s de límit, missatge d'espera, reserva, model més ràpid |
| JSON invàlid o català fluix | Mitjana | zod, reintent, exemples al prompt, calibratge |
| Impactes de la biblioteca massa positius | Mitjana | Equilibrar-los amb l'Eloi abans de fer-los servir |
| Filtrar la clau | Baixa | Només al backend, `.env` ignorat |

## 6. Tests

```bash
npm test            # backend (vitest) i app (node --test)
npm run typecheck   # backend i app
```

Cobreixen el motor, la capa d'IA (amb proveïdors falsos: JSON invàlid → reintent → reserva, temps
esgotat), la càrrega i validació del contingut i de la biblioteca, l'API i el flux de l'app.

## 7. Arrencar en local

Requisits: Node 20.12+ i l'app **Expo Go** al mòbil, a la mateixa wifi que el portàtil. L'app fa servir l'SDK 57 d'Expo.

```bash
npm run setup                 # una vegada: instal·la backend i app (npm ci) i crea backend/.env si no hi és
npm run dev:backend           # terminal 1: escolta al port 3001 i mostra la IP del portàtil
npm run dev:app               # terminal 2: escaneja el QR amb Expo Go, o prem "w" per obrir-la al navegador
```

Si algú canvia dependències (un `package.json` o un `package-lock.json`), torna a fer `npm run setup`.

Des de l'arrel també es pot fer `npm run dev:backend`, `npm run dev:app`, `npm test`,
`npm run typecheck` i `npm run provar -- situacio-2 "Mantenir l'horari actual"`.

L'app troba el backend sola: agafa la IP amb què Expo Go s'ha connectat al portàtil i hi posa el port
3001 (a la versió web, `localhost:3001`). `EXPO_PUBLIC_API_URL` a `frontend/.env` només cal per forçar una
altra adreça, per exemple en mode túnel. Si la canvies, reinicia amb `npx expo start -c`.

Si el mòbil no arriba al backend: comprova que el portàtil i el mòbil són a la mateixa xarxa, que el
tallafoc deixa passar el port 3001 (`sudo ufw allow 3001/tcp`) i prova `http://<IP>:3001/api/health` al
navegador del mòbil.

## 8. Pendent de decidir

Vegeu la secció 7 de [`DECISIONS.md`](DECISIONS.md). Els punts que afecten la IA són dos: com es fan servir
els impactes de la biblioteca, i el proveïdor i el model de la demo.
