from fastapi import FastAPI

app = FastAPI(title="DebBug's Bunny - Convivència")


@app.get("/health")
def health():
    return {"status": "ok"}
