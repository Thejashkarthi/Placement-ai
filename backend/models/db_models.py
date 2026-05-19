from pydantic import BaseModel, Field
from typing import Optional, Any
from datetime import datetime

# ── Drive ─────────────────────────────────────────────────────────────
class DriveCreateRequest(BaseModel):
    title: str
    jd_text: str
    stipend: Optional[str] = None
    location: Optional[str] = None
    seats: Optional[int] = None
    mode: str = Field(..., pattern="^(strict|open)$")

class DriveResponse(BaseModel):
    id: str
    company_id: str
    title: str
    jd_text: str
    stipend: Optional[str]
    location: Optional[str]
    seats: Optional[int]
    mode: str
    status: str
    intro_video_url: Optional[str]
    ai_round_suggestion: Optional[Any]
    created_at: datetime

# ── Round ─────────────────────────────────────────────────────────────
class RoundResponse(BaseModel):
    id: str
    drive_id: str
    round_number: int
    type: str
    name: str
    duration_mins: int
    cutoff_percent: int
    questions_json: Optional[Any]
    created_at: datetime

# ── Attempt ───────────────────────────────────────────────────────────
class AttemptStartRequest(BaseModel):
    student_id: str
    round_id: str
    drive_id: str

class AttemptSubmitRequest(BaseModel):
    answers_json: dict
    submitted_at: Optional[str] = None

# ── Decision ──────────────────────────────────────────────────────────
class DecisionUpdateRequest(BaseModel):
    result: str = Field(..., pattern="^(hire|reject)$")
    student_id: Optional[str] = None # Added for context when updating

# ── Auth ──────────────────────────────────────────────────────────────
class UserRegisterRequest(BaseModel):
    email: str
    password: str
    role: str = Field(..., pattern="^(company|student)$")
    name: str

class UserLoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    role: str
