import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.analysis import router as analysis_router
from app.routes.proposals import router as proposals_router


load_dotenv(Path(__file__).resolve().parents[1] / ".env")

app = FastAPI(
    title="BriefReady API",
    version="0.1.0"
)

app.include_router(analysis_router)
app.include_router(proposals_router)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "briefready-api"
    }