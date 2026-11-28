# 🐰 DebBug's Bunny — Convivència en joc

> Projecte de l'equip **DebBug's Bunny** per a la **HackEPS 2026** (10a edició, Lleida)
> Repte de **La Paeria**: *Convivència en joc*, en el marc del Pacte per la Convivència i el Civisme de Lleida.

Una experiència digital interactiva on la persona usuària pren decisions sobre l'ús compartit de l'espai públic i veu com cada decisió afecta de manera diferent veïns, joves, comerciants, gent gran i persones amb mobilitat reduïda.

---

## 🎯 El repte

La ciutat és un espai compartit per persones amb necessitats, interessos i percepcions diferents. Una mateixa decisió pot beneficiar unes persones i perjudicar-ne d'altres.

L'objectiu és **reflexionar, aprendre i conscienciar** sobre convivència i civisme mitjançant mecàniques de joc.

## 🕹️ Com funciona

1. **Situació**: es presenta un conflicte real de l'espai públic (p. ex. soroll nocturn a una plaça, una terrassa que ocupa la vorera).
2. **Decisió**: la persona usuària tria com actuar entre diverses opcions.
3. **Conseqüències**: cada perfil de ciutadania reacciona i els seus indicadors (benestar, accessibilitat, activitat econòmica, seguretat...) pugen o baixen.
4. **Resum final**: la IA analitza el conjunt de decisions preses i n'ofereix una reflexió sobre l'equilibri aconseguit.

## ✅ Requisits de la demo

| Requisit | Com el cobrim |
| --- | --- |
| Mínim 2 situacions | `soroll-placa` i `terrassa-vorera` (a [`content/scenarios/`](content/scenarios/)) |
| Mínim 3 perfils | 5 perfils: veí, jove, comerciant, gent gran, mobilitat reduïda ([`content/profiles.json`](content/profiles.json)) |
| Decisions de l'usuari | Targetes de decisió a cada situació |
| Conseqüències diferenciades | Motor que aplica l'impacte de cada decisió per perfil ([`backend/app/engine/`](backend/app/engine/)) |
| Ús real de la IA | Veu de cada perfil, adaptació d'escenaris i anàlisi final (veure a sota) |

## 🤖 Ús de la intel·ligència artificial

La IA no és decorativa: forma part del bucle de joc.

- **Simulació de perfils**: cada perfil ciutadà "respon" a la decisió amb la seva pròpia veu i arguments, generats per un LLM a partir de la seva descripció.
- **Adaptació d'escenaris**: les situacions es poden variar (barri, hora, context) perquè cada partida sigui diferent.
- **Anàlisi de decisions**: al final, la IA resumeix qui ha guanyat i qui ha perdut amb les decisions preses i proposa una reflexió.

Els prompts són fitxers `.md` versionats a [`content/prompts/`](content/prompts/). Hi ha un **fallback** sense IA (respostes predefinides) perquè la demo funcioni encara que falli la connexió amb el model.

## 🏗️ Arquitectura

```text
frontend (React + Vite)  ──►  backend (FastAPI)  ──►  LLM
                                   │
                                   └──►  content/ (perfils, escenaris, prompts en JSON/MD)
```

- **Frontend**: pantalles d'inici, situació i resultats; targetes de decisió i barres d'indicadors.
- **Backend**: rutes `/scenario`, `/decision` i `/summary`; motor d'indicadors; client de l'LLM amb fallback.
- **Contingut**: editable sense tocar codi, perquè qualsevol membre de l'equip pugui afegir situacions o perfils.

## 📁 Estructura del repositori

```text
├── frontend/          # client web
│   └── src/
│       ├── components/  # targetes de decisió, barres d'indicadors...
│       ├── screens/     # inici, situació, resultats
│       ├── game/        # estat de la partida al client
│       └── api/         # crides al backend
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routes/      # /scenario, /decision, /summary
│   │   ├── engine/      # decisió → canvi d'indicadors per perfil
│   │   └── ai/          # client de l'LLM + fallback
│   └── requirements.txt
├── content/
│   ├── profiles.json
│   ├── scenarios/
│   └── prompts/
└── docs/              # pitch, diagrama d'arquitectura, captures
```

## 🚀 Com arrencar-ho

**Requisits**: Python 3.10+ i Node.js 18+.

```bash
# 1. Variables d'entorn
cp .env.example .env      # i omple API_KEY (el .env no es puja mai)

# 2. Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload      # http://localhost:8000/health

# 3. Frontend
cd frontend
npm install
npm run dev                         # http://localhost:5173
```

## ✍️ Afegir contingut

- **Nou perfil**: afegeix una entrada a `content/profiles.json`.
- **Nova situació**: crea un fitxer `content/scenarios/<nom>.json` amb les decisions i l'impacte de cadascuna per perfil.
- **Canviar el comportament de la IA**: edita el prompt corresponent a `content/prompts/`.

## 👥 Equip — DebBug's Bunny

| Nom | Rol |
| --- | --- |
| *Pendent* | *Pendent* |

---

HackEPS 2026 · Repte de La Paeria · Lleida
