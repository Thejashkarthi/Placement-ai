import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="PlacementAI API",
    description="Backend API for the PlacementAI platform",
    version="3.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001", "http://127.0.0.1:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to PlacementAI API"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

import routers.auth as auth
import routers.drives as drives
import routers.rounds as rounds
import routers.attempts as attempts
import routers.decisions as decisions
import routers.websocket as websocket

app.include_router(auth.router, prefix="/auth")
app.include_router(drives.router, prefix="/drives")
app.include_router(rounds.router, prefix="/rounds")
app.include_router(attempts.router, prefix="/attempts")
app.include_router(decisions.router, prefix="/decisions")
app.include_router(websocket.router, prefix="/ws")
