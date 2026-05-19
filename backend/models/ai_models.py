from pydantic import BaseModel
from typing import List, Optional

# ── Agent 1: JD Analysis ─────────────────────────────────────────────────────
class JDAnalysis(BaseModel):
    company_name: str = ""
    role_title: str
    seniority: str                    # junior | mid | senior
    domain: str                       # software | data | design | finance | other
    required_skills: List[str]
    nice_to_have_skills: List[str]
    company_culture_signals: List[str]
    interview_difficulty: str         # easy | medium | hard
    role_summary: str

# ── Agent 2: Web Research ─────────────────────────────────────────────────────
class HiringPattern(BaseModel):
    company_name: str
    typical_rounds: List[str]
    round_count: int
    common_question_types: List[str]
    difficulty_notes: str

class RoundDetail(BaseModel):
    round_name: str
    round_type: str
    what_it_tests: str
    typical_duration_mins: int
    tips_for_students: str

class WebResearchResult(BaseModel):
    company_overview: Optional[str] = None
    company_hiring_style: Optional[str] = None
    patterns: List[HiringPattern]
    recommended_rounds: List[str]
    recommended_count: int
    round_details: Optional[List[RoundDetail]] = None
    key_skills_to_highlight: Optional[List[str]] = None
    preparation_advice: Optional[str] = None
    reasoning: str

# ── Agent 3: Round Design ─────────────────────────────────────────────────────
class RoundDesign(BaseModel):
    round_number: int
    type: str                         # aptitude | coding | hr
    name: str
    duration_mins: int
    cutoff_percent: int
    focus_areas: List[str]
    question_count: int

class DriveDesign(BaseModel):
    rounds: List[RoundDesign]
    total_rounds: int
    design_reasoning: str

# ── Agent 4: Questions ────────────────────────────────────────────────────────
class MCQOption(BaseModel):
    key: str
    value: str

class MCQQuestion(BaseModel):
    id: str
    question: str
    options: List[MCQOption]
    correct_key: str
    explanation: str
    difficulty: str
    topic: str

class CodingQuestion(BaseModel):
    id: str
    title: str
    description: str
    examples: List[dict]
    constraints: List[str]
    test_cases: List[dict]            # {input, expected, is_hidden}
    difficulty: str
    topics: List[str]
    hints: List[str]

class HRQuestion(BaseModel):
    id: str
    question: str
    type: str                         # behavioural | motivational | situational | self_awareness
    what_we_look_for: str
    red_flags: List[str]
    positive_signals: List[str]

class GeneratedQuestions(BaseModel):
    round_type: str
    mcq_questions: Optional[List[MCQQuestion]] = None
    coding_question: Optional[CodingQuestion] = None
    hr_questions: Optional[List[HRQuestion]] = None

# ── Agent 5: Evaluation ───────────────────────────────────────────────────────
class DimensionScore(BaseModel):
    score: float
    comment: str

class MCQEvaluation(BaseModel):
    question_id: str
    student_answer: str
    correct_answer: str
    is_correct: bool
    reasoning: str

class HRQuestionEvaluation(BaseModel):
    question_id: str
    communication: DimensionScore
    relevance: DimensionScore
    culture_fit: DimensionScore
    motivation: DimensionScore
    self_awareness: DimensionScore
    question_score: float
    red_flags: List[str]
    positive_signals: List[str]

class CodingEvaluation(BaseModel):
    correctness_score: float
    quality_score: float
    final_score: float
    time_complexity: str
    space_complexity: str
    code_quality_notes: List[str]
    edge_cases_missed: List[str]
    positive_notes: List[str]

class RoundEvaluation(BaseModel):
    student_id: str
    round_id: str
    round_type: str
    score: float
    mcq_evaluation: Optional[List[MCQEvaluation]] = None
    hr_evaluation: Optional[List[HRQuestionEvaluation]] = None
    coding_evaluation: Optional[CodingEvaluation] = None
    overall_feedback: str
    strengths: List[str]
    weaknesses: List[str]

# ── AI Summary ────────────────────────────────────────────────────────────────
class AISummary(BaseModel):
    summary_paragraph: str
    verdict: str                      # Strong Hire | Maybe | No Hire
    overall_score: float
    top_strengths: List[str]
    key_weaknesses: List[str]
    hire_confidence: float

# ── Video Generation ──────────────────────────────────────────────────────────
class VideoSlide(BaseModel):
    slide_number: int
    title: str
    bullet_points: List[str]
    narration_script: str

class VideoScript(BaseModel):
    company_name: str
    role_title: str
    slides: List[VideoSlide]
    total_narration_seconds: int
