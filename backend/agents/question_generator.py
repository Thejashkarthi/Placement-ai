from llm_client import call_llm
from rag.retriever import retrieve_questions
from models.ai_models import JDAnalysis, RoundDesign, GeneratedQuestions

def generate_questions(jd_analysis: JDAnalysis, round_design: RoundDesign) -> GeneratedQuestions:
    rag_context = retrieve_questions(
        role=jd_analysis.role_title,
        domain=jd_analysis.domain,
        round_type=round_design.type,
        skills=jd_analysis.required_skills,
        k=10
    )

    if round_design.type == "aptitude":
        return _gen_mcq(jd_analysis, round_design, rag_context)
    elif round_design.type == "coding":
        return _gen_coding(jd_analysis, round_design, rag_context)
    elif round_design.type == "hr":
        return _gen_hr(jd_analysis, round_design, rag_context)


def _gen_mcq(jd, rd, context) -> GeneratedQuestions:
    import random
    seed = random.randint(1, 10000)
    skills_str = ', '.join(jd.required_skills) if jd.required_skills else jd.domain

    prompt = f"""Generate {rd.question_count} highly ROLE-SPECIFIC MCQ aptitude/technical screening questions for:
- Company: {jd.company_name}
- Role: {jd.role_title}
- Domain: {jd.domain}
- Core Skills: {skills_str}
- Variety seed: {seed}

CRITICAL RULES:
1. ALL questions MUST directly test knowledge relevant to "{jd.role_title}" at "{jd.company_name}".
2. At least 70% of questions must test TECHNICAL domain skills (e.g., {skills_str}).
3. Remaining 30% can be logical reasoning, but must be framed in a {jd.domain} context.
4. DO NOT ask generic algebra, basic arithmetic, or verbal questions like "2x+5=11" or "find synonyms".
5. Difficulty mix: 30% easy, 50% medium, 20% hard.
6. Each question must be distinctly different from others.

Focus areas: {', '.join(rd.focus_areas)}

Return JSON:
{{
  "round_type": "aptitude",
  "mcq_questions": [
    {{
      "id": "q1",
      "question": "A specific {jd.role_title}-relevant technical question...",
      "options": [
        {{"key": "A", "value": "option text"}},
        {{"key": "B", "value": "option text"}},
        {{"key": "C", "value": "option text"}},
        {{"key": "D", "value": "option text"}}
      ],
      "correct_key": "B",
      "explanation": "why B is correct, with technical justification",
      "difficulty": "easy|medium|hard",
      "topic": "specific technical topic (e.g., SQL indexing, query optimization)"
    }}
  ]
}}"""

    data = call_llm(prompt, max_tokens=8000)
    return GeneratedQuestions(**data)


def _gen_coding(jd, rd, context) -> GeneratedQuestions:
    import random
    difficulty_map = {"junior": "easy to medium", "mid": "medium", "senior": "medium to hard"}
    difficulty = difficulty_map.get(jd.seniority, "medium")
    seed = random.randint(1, 10000)

    prompt = f"""Generate 1 HIGHLY NOVEL coding problem specifically tailored for a {jd.role_title} role at {jd.company_name} (Domain: {jd.domain}).
Do NOT generate standard or common LeetCode problems (e.g., Two Sum, Fibonacci). 
Instead, wrap the problem in a real-world, practical business scenario relevant to {jd.domain}. Think of a custom parsing, data processing, optimization, or logic challenge.

Random variety seed: {seed}
Difficulty: {difficulty}
Focus: {', '.join(rd.focus_areas)}
Time limit: solvable within {rd.duration_mins} minutes

Return JSON EXACTLY matching this structure:
{{
  "round_type": "coding",
  "coding_question": {{
    "id": "code1",
    "title": "A highly creative and relevant custom title",
    "description": "Full description of the practical business scenario, rules, input/output formats, and edge cases.",
    "examples": [
      {{"input": "Example raw input", "output": "Example expected output", "explanation": "Why this happens"}}
    ],
    "constraints": ["Realistic constraints"],
    "test_cases": [
      {{"input": "valid_input_string1", "expected": "valid_output1", "is_hidden": false}},
      {{"input": "valid_input_string2", "expected": "valid_output2", "is_hidden": false}},
      {{"input": "valid_input_string3", "expected": "valid_output3", "is_hidden": true}},
      {{"input": "valid_input_string4", "expected": "valid_output4", "is_hidden": true}},
      {{"input": "valid_input_string5", "expected": "valid_output5", "is_hidden": true}}
    ],
    "difficulty": "{difficulty}",
    "topics": ["relevant_topic_1"],
    "hints": ["A helpful hint"]
  }}
}}
CRITICAL: The test cases MUST contain REAL, valid input/output data according to your problem statement. DO NOT use placeholders like 'large_input_1'. Produce the exact raw string inputs and outputs."""

    data = call_llm(prompt, max_tokens=4000)
    return GeneratedQuestions(**data)


def _gen_hr(jd, rd, context) -> GeneratedQuestions:
    import random
    seed = random.randint(1, 10000)
    prompt = f"""Generate {rd.question_count} HIGH-END, PRACTICAL Scenario-based technical/HR interview questions for a {jd.role_title} at a {jd.domain} company ({jd.company_name}).

Do NOT ask standard, boring behavioural HR questions like "Tell me about a time you had a conflict."
Instead, provide TRICKY, real-time situational questions. Examples: Production outages, architectural trade-offs, handling sudden scope changes with technical debt, defending a controversial technical choice to non-technical stakeholders, etc. Make them highly relevant to {jd.role_title}.

Random variety seed: {seed}
Culture signals: {', '.join(jd.company_culture_signals)}

Return JSON:
{{
  "round_type": "hr",
  "hr_questions": [
    {{
      "id": "scenario1",
      "question": "A complex, multi-layered practical scenario involving a technical/business trade-off...",
      "type": "situational|system_design_tradeoff|incident_response|ethics",
      "what_we_look_for": "what a top-tier answer contains",
      "red_flags": ["concerning answer pattern 1"],
      "positive_signals": ["good signal 1", "good signal 2"]
    }}
  ]
}}"""

    data = call_llm(prompt, max_tokens=4000)
    return GeneratedQuestions(**data)
