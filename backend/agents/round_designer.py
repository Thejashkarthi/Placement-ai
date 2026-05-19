from llm_client import call_llm
from models.ai_models import JDAnalysis, WebResearchResult, DriveDesign, RoundDesign
import json

def design_rounds(
    jd_analysis: JDAnalysis,
    research: WebResearchResult,
    mode: str = "strict"
) -> DriveDesign:

    prompt = f"""Design a campus placement drive round structure.

ROLE: {jd_analysis.role_title} ({jd_analysis.seniority})
DOMAIN: {jd_analysis.domain}
SKILLS: {', '.join(jd_analysis.required_skills)}
DIFFICULTY: {jd_analysis.interview_difficulty}
RESEARCH FINDING: {research.reasoning}
RECOMMENDED ROUNDS: {research.recommended_rounds}
MODE: {mode}

Return this JSON:
{{
  "rounds": [
    {{
      "round_number": 1,
      "type": "aptitude",
      "name": "Initial Screening",
      "duration_mins": 45,
      "cutoff_percent": 70,
      "focus_areas": ["logical", "quantitative"],
      "question_count": 20
    }},
    {{
      "round_number": 2,
      "type": "coding",
      "name": "Technical Assignment",
      "duration_mins": 60,
      "cutoff_percent": 60,
      "focus_areas": ["algorithms", "problem solving"],
      "question_count": 1
    }},
    {{
      "round_number": 3,
      "type": "hr",
      "name": "Situational Interview",
      "duration_mins": 30,
      "cutoff_percent": 50,
      "focus_areas": ["culture fit", "scenario resolution"],
      "question_count": 5
    }}
  ],
  "total_rounds": 3,
  "design_reasoning": "explanation of design choices"
}}

CRITICAL DESIGN RULES:
1. You MUST generate a FULL pipeline (e.g., typically 3 rounds). Do NOT output just one round!
2. aptitude: 15-30 questions, 20-60 min, cutoff 60-75%
3. coding: 1-2 problems, 45-90 min, cutoff 50-70%
4. hr: 6-8 questions, 20-35 min, cutoff 50%
5. ALWAYS end with the hr round.
6. Software/Data roles MUST include a coding round."""

    data = call_llm(prompt, max_tokens=3000)
    rounds = [RoundDesign(**r) for r in data["rounds"]]
    return DriveDesign(
        rounds=rounds,
        total_rounds=data["total_rounds"],
        design_reasoning=data["design_reasoning"]
    )
