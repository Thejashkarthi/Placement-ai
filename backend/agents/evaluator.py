from llm_client import call_llm, call_llm_raw
from rag.retriever import retrieve_rubric
from utils.judge0 import run_all_tests
from models.ai_models import (
    GeneratedQuestions, RoundEvaluation,
    MCQEvaluation, HRQuestionEvaluation, CodingEvaluation, DimensionScore
)

LANGUAGE_IDS = {
    "python": 71, "javascript": 63,
    "java": 62, "cpp": 54, "c": 50
}

async def evaluate_attempt(
    round_type: str,
    questions: GeneratedQuestions,
    student_answers: dict,
    jd_context: str,
    student_id: str,
    round_id: str
) -> RoundEvaluation:

    if round_type == "aptitude":
        return _eval_mcq(questions, student_answers, student_id, round_id)
    elif round_type == "coding":
        return await _eval_coding(questions, student_answers, jd_context, student_id, round_id)
    elif round_type == "hr":
        return _eval_hr(questions, student_answers, jd_context, student_id, round_id)

def _eval_mcq(questions, answers, student_id, round_id) -> RoundEvaluation:
    evals = []
    correct = 0

    # DEV MODE limit: only evaluate the first 5 questions to match the frontend limit
    mcq_list = questions.mcq_questions[:5] if len(questions.mcq_questions) > 5 else questions.mcq_questions

    for q in mcq_list:
        student_ans = answers.get(q.id, "")
        is_correct = student_ans.upper() == q.correct_key.upper()
        if is_correct:
            correct += 1
        evals.append(MCQEvaluation(
            question_id=q.id,
            student_answer=student_ans,
            correct_answer=q.correct_key,
            is_correct=is_correct,
            reasoning=q.explanation
        ))

    score = round((correct / len(evals)) * 100, 2) if evals else 0

    return RoundEvaluation(
        student_id=student_id,
        round_id=round_id,
        round_type="aptitude",
        score=score,
        mcq_evaluation=evals,
        overall_feedback=f"Answered {correct} of {len(evals)} correctly. Score: {score}/100.",
        strengths=[f"Strong in {q.topic}" for q, e in zip(questions.mcq_questions, evals) if e.is_correct][:3],
        weaknesses=[f"Review {q.topic}" for q, e in zip(questions.mcq_questions, evals) if not e.is_correct][:3]
    )


async def _eval_coding(questions, answers, jd_context, student_id, round_id) -> RoundEvaluation:
    cq = questions.coding_question
    code = answers.get(cq.id, "")
    language_id = answers.get("language_id", 71)

    # Step 1: Run through self-hosted Judge0
    judge0_result = await run_all_tests(code, language_id, cq.test_cases)
    correctness = judge0_result["score"]

    # Step 2: By user request, bypass LLM Quality checks and use pure correctness score
    coding_eval = CodingEvaluation(
        correctness_score=correctness,
        quality_score=100.0,
        final_score=correctness,
        time_complexity="N/A (Automated test grading)",
        space_complexity="N/A",
        code_quality_notes=["Code evaluation simplified to correctness only as per requirements."],
        edge_cases_missed=[],
        positive_notes=["Algorithm correctly executed test logic."]
    )

    return RoundEvaluation(
        student_id=student_id,
        round_id=round_id,
        round_type="coding",
        score=round(coding_eval.final_score, 2),
        coding_evaluation=coding_eval,
        overall_feedback=f"Passed {judge0_result['passed']}/{judge0_result['total']} tests. Score: {correctness:.0f}/100.",
        strengths=coding_eval.positive_notes[:3],
        weaknesses=[]
    )


def _eval_hr(questions, answers, jd_context, student_id, round_id) -> RoundEvaluation:
    hr_evals = []

    for q in questions.hr_questions:
        student_answer = answers.get(q.id, "")
        rubric = retrieve_rubric(round_type="hr", question_type=q.type)

        prompt = f"""Evaluate this HR interview answer.

ROLE CONTEXT: {jd_context[:300] if jd_context else 'software engineer'}

QUESTION: {q.question}
TYPE: {q.type}
WHAT WE LOOK FOR: {q.what_we_look_for}
RED FLAGS: {', '.join(q.red_flags)}
POSITIVE SIGNALS: {', '.join(q.positive_signals)}

RUBRIC: {rubric}

CANDIDATE ANSWER: "{student_answer}"

Score each dimension 0-10:
- communication (25%): clear structure, no rambling
- relevance (25%): answered the question, gave specific example
- culture_fit (20%): values aligned, no blame shifting
- motivation (15%): genuine interest, not generic
- self_awareness (15%): honest, takes ownership

Return JSON:
{{
  "question_id": "{q.id}",
  "communication": {{"score": 0-10, "comment": "observation"}},
  "relevance": {{"score": 0-10, "comment": "observation"}},
  "culture_fit": {{"score": 0-10, "comment": "observation"}},
  "motivation": {{"score": 0-10, "comment": "observation"}},
  "self_awareness": {{"score": 0-10, "comment": "observation"}},
  "question_score": 0-10,
  "red_flags": ["any observed"],
  "positive_signals": ["any observed"]
}}"""

        data = call_llm(prompt, max_tokens=1500)

        # Calculate weighted score
        data["question_score"] = round(
            data["communication"]["score"] * 0.25 +
            data["relevance"]["score"] * 0.25 +
            data["culture_fit"]["score"] * 0.20 +
            data["motivation"]["score"] * 0.15 +
            data["self_awareness"]["score"] * 0.15,
            2
        )

        hr_evals.append(HRQuestionEvaluation(
            question_id=data["question_id"],
            communication=DimensionScore(**data["communication"]),
            relevance=DimensionScore(**data["relevance"]),
            culture_fit=DimensionScore(**data["culture_fit"]),
            motivation=DimensionScore(**data["motivation"]),
            self_awareness=DimensionScore(**data["self_awareness"]),
            question_score=data["question_score"],
            red_flags=data.get("red_flags", []),
            positive_signals=data.get("positive_signals", [])
        ))

    avg = sum(e.question_score for e in hr_evals) / len(hr_evals)
    final_score = round(avg * 10, 2)

    return RoundEvaluation(
        student_id=student_id,
        round_id=round_id,
        round_type="hr",
        score=final_score,
        hr_evaluation=hr_evals,
        overall_feedback=f"HR Round score: {final_score}/100.",
        strengths=list(set(s for e in hr_evals for s in e.positive_signals))[:4],
        weaknesses=list(set(f for e in hr_evals for f in e.red_flags))[:3]
    )

def generate_ai_summary(
    all_round_evaluations: list,
    student_name: str,
    student_college: str,
    jd_context: str
) -> dict:
    round_summaries = "\\n".join([
        f"Round {{e.round_type.upper()}}: Score {{e.score}}/100 | "
        f"Strengths: {{', '.join(e.strengths[:2])}} | "
        f"Weaknesses: {{', '.join(e.weaknesses[:2])}}"
        for e in all_round_evaluations
    ])

    weights = {{"aptitude": 0.25, "coding": 0.45, "hr": 0.30}}
    overall = sum(
        e.score * weights.get(e.round_type, 0.33)
        for e in all_round_evaluations
    )

    prompt = f"""Write a candidate assessment for a hiring manager.

CANDIDATE: {{student_name}} from {{student_college}}
ROLE: {{jd_context[:200] if jd_context else 'Software Engineer'}}

PERFORMANCE:
{{round_summaries}}

WEIGHTED OVERALL SCORE: {{overall:.1f}}/100

Write:
1. A 4-5 sentence assessment paragraph. Be specific — mention actual scores and observations. 
   Start with overall performance tone. Mention standout moments. Note concerns. End with clear recommendation.
2. verdict: Strong Hire | Maybe | No Hire
3. top_strengths: max 4 skill/trait tags
4. key_weaknesses: max 3 tags
5. hire_confidence: 0.0 to 1.0

Return JSON:
{{
  "summary_paragraph": "full paragraph here...",
  "verdict": "Strong Hire|Maybe|No Hire",
  "overall_score": {{overall:.1f}},
  "top_strengths": ["tag1", "tag2", "tag3"],
  "key_weaknesses": ["tag1", "tag2"],
  "hire_confidence": 0.0-1.0
}}"""

    return call_llm(prompt, max_tokens=1500)
