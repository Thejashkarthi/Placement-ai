from llm_client import call_llm
from models.ai_models import JDAnalysis

def analyze_jd(jd_text: str, company_name: str) -> JDAnalysis:
    prompt = f"""Analyze this Job Description for {company_name}.

JD TEXT:
{jd_text}

Return JSON matching this exact schema:
{{
  "role_title": "exact role title",
  "seniority": "junior|mid|senior",
  "domain": "software|data|design|finance|marketing|operations|other",
  "required_skills": ["skill1", "skill2"],
  "nice_to_have_skills": ["skill1"],
  "company_culture_signals": ["fast-paced", "collaborative"],
  "interview_difficulty": "easy|medium|hard",
  "role_summary": "2-sentence summary of the role"
}}"""

    data = call_llm(prompt, max_tokens=1000)
    result = JDAnalysis(**data)
    result.company_name = company_name
    return result
