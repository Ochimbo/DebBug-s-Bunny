# DebBug's Bunny — Convivència

Joc de decisions sobre convivència als barris: cada decisió modifica uns indicadors segons el perfil afectat (veí, jove, comerciant, gent gran, mobilitat reduïda).

## Estructura

- `frontend/` — client (p. ex. React + Vite)
- `backend/` — API (p. ex. FastAPI): `/scenario`, `/decision`, `/summary`
- `content/` — perfils, escenaris i prompts editables sense tocar codi
- `docs/` — pitch, diagrama d'arquitectura, captures

## Com arrencar-ho

```bash
cp .env.example .env   # omple API_KEY
# backend
cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload
```

## Equip

DebBug's Bunny — HackEps
