"""
agents/web_research.py

Performs DUAL web research:
  1. Company-specific: How does THIS company hire for this role?  
  2. Industry-wide:    How do companies generally hire for this type of role?

Both results are synthesised into a WebResearchResult that:
  - Powers the round_designer (what rounds to create)
  - Powers the content_creator (what to say in the intro-video PPT script)
"""

from langchain_community.tools.tavily_search import TavilySearchResults
from llm_client import call_llm
from models.ai_models import JDAnalysis, WebResearchResult
import json, os


def research_hiring_patterns(
    jd_analysis: JDAnalysis,
    company_name: str
) -> WebResearchResult:

    tavily = TavilySearchResults(max_results=5, tavily_api_key=os.getenv("TAVILY_API_KEY"))

    # ── Search 1: Company-specific hiring process ─────────────────────────────
    q1 = f"{company_name} {jd_analysis.role_title} interview process rounds 2024 2025"
    company_results = tavily.invoke(q1)
    company_text = json.dumps(company_results[:3], ensure_ascii=False)

    # ── Search 2: Industry-wide hiring patterns for this role ─────────────────
    q2 = f"{jd_analysis.role_title} {jd_analysis.domain} campus placement interview rounds typical process"
    industry_results = tavily.invoke(q2)
    industry_text = json.dumps(industry_results[:3], ensure_ascii=False)

    # ── Synthesise both into structured recommendation ─────────────────────────
    prompt = f"""You are an expert campus recruitment strategist.

COMPANY: {company_name}
ROLE: {jd_analysis.role_title}
DOMAIN: {jd_analysis.domain}
SENIORITY: {jd_analysis.seniority}
REQUIRED SKILLS: {', '.join(jd_analysis.required_skills)}
INTERVIEW DIFFICULTY: {jd_analysis.interview_difficulty}

=== SEARCH RESULT A: {company_name} hiring process ===
{company_text}

=== SEARCH RESULT B: Industry-wide {jd_analysis.role_title} hiring patterns ===
{industry_text}

Based on BOTH sources, return this JSON:
{{
  "company_overview": "2-3 sentence factual overview of {company_name} - what they do, their culture, what they value in candidates",
  "company_hiring_style": "How {company_name} specifically runs its hiring - their philosophy, what they emphasize",
  "patterns": [
    {{
      "company_name": "{company_name}",
      "typical_rounds": ["aptitude", "technical", "coding", "hr"],
      "round_count": 3,
      "common_question_types": ["DSA", "system design", "logical reasoning"],
      "difficulty_notes": "specific difficulty notes based on research"
    }}
  ],
  "recommended_rounds": ["aptitude", "coding", "hr"],
  "recommended_count": 3,
  "round_details": [
    {{
      "round_name": "Cognitive Aptitude Test",
      "round_type": "aptitude",
      "what_it_tests": "Logical reasoning, numerical ability, verbal comprehension",
      "typical_duration_mins": 45,
      "tips_for_students": "Focus on speed and accuracy. Practice quantitative reasoning."
    }}
  ],
  "key_skills_to_highlight": ["skill1", "skill2", "skill3"],
  "preparation_advice": "Specific preparation tips for this role at this company",
  "reasoning": "Why these rounds suit this role and company"
}}"""

    data = call_llm(prompt, max_tokens=3000)
    return WebResearchResult(**data)
