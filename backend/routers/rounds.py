from fastapi import APIRouter
from database import get_supabase
from agents.question_generator import generate_questions
from models.ai_models import GeneratedQuestions
import json

router = APIRouter(tags=["rounds"])

@router.get("/{id}")
async def get_round(id: str):
    db = get_supabase()
    res = db.table("rounds").select("*").eq("id", id).single().execute()
    return {"round": res.data}

@router.post("/{id}/start")
async def start_round(id: str, student_info: dict):
    from fastapi import HTTPException
    from _datetime import datetime, timezone
    import traceback
    db = get_supabase()
    try:
        user_id = student_info.get("student_id")
        if not user_id:
            raise HTTPException(status_code=400, detail="student_id is required")
        student_res = db.table("students").select("id").eq("user_id", user_id).execute()
        if not student_res.data:
            raise HTTPException(status_code=404, detail=f"Student not found for user_id={user_id}")
        student_id = student_res.data[0]["id"]

        # DEV MODE: delete any existing attempt and start fresh (allows re-attempting)
        db.table("attempts").delete().eq("student_id", student_id).eq("round_id", id).execute()

        drive_id = student_info.get("drive_id")
        # Also reset registration status
        if drive_id:
            try:
                round_info = db.table("rounds").select("round_number").eq("id", id).single().execute().data
                if round_info:
                    db.table("registrations").update({
                        "status": "in_progress"
                    }).eq("student_id", student_id).eq("drive_id", drive_id).execute()
            except Exception as reg_err:
                print(f"Warning: could not reset registration: {reg_err}")

        # Create a fresh attempt entry
        attempt = db.table("attempts").insert({
            "student_id": student_id,
            "round_id": id,
            "drive_id": drive_id,
            "started_at": datetime.now(timezone.utc).isoformat(),
            "answers_json": {}
        }).execute()
        return {"message": "Round started (fresh attempt)", "attempt_id": attempt.data[0]["id"]}
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to start round: {str(e)}")

@router.patch("/{id}/autosave")
async def autosave_round(id: str, payload: dict):
    db = get_supabase()
    user_id = payload.get("student_id")
    student_res = db.table("students").select("id").eq("user_id", user_id).execute()
    student_id = student_res.data[0]["id"]
    student_answers = payload.get("answers")
    db.table("attempts").update({
        "answers_json": student_answers
    }).eq("student_id", student_id).eq("round_id", id).execute()
    return {"message": "Autosaved successfully"}

@router.post("/{id}/submit")
async def submit_round(id: str, payload: dict):
    from fastapi import HTTPException
    from _datetime import datetime, timezone
    from agents.evaluator import evaluate_attempt
    from routers.attempts import handle_post_evaluation
    from routers.websocket import manager
    import ast
    
    db = get_supabase()

    user_id = payload.get("student_id")
    student_res = db.table("students").select("id").eq("user_id", user_id).execute()
    student_id = student_res.data[0]["id"]
    
    drive_id = payload.get("drive_id")
    student_answers = payload.get("answers")

    round_info = db.table("rounds").select("*").eq("id", id).single().execute().data
    drive_info = db.table("drives").select("*").eq("id", drive_id).single().execute().data
    
    from _datetime import datetime, timezone
    # Check attempt - using latest to avoid multiple record error
    attempt_res = db.table("attempts").select("*").eq("student_id", student_id).eq("round_id", id).order("started_at", desc=True).limit(1).execute()
    attempt = attempt_res.data[0] if attempt_res.data else None
    if not attempt:
        # DEV MODE: auto-create attempt if missing (resilient fallback)
        print(f"Warning: attempt not found for student={student_id} round={id}. Auto-creating.")
        insert_res = db.table("attempts").insert({
            "student_id": student_id,
            "round_id": id,
            "drive_id": drive_id,
            "started_at": datetime.now(timezone.utc).isoformat(),
            "answers_json": {}
        }).execute()
        attempt = insert_res.data[0] if insert_res.data else {}
    
    # DEV MODE: allow re-submission even if already submitted — just re-evaluate

    # We assume config generated holds proper GeneratedQuestion dictionary
    questions_json = round_info.get("config")
    round_type = round_info.get("round_type")

    # Validate HR word count
    if round_type == "hr" and student_answers:
        for qid, ans in student_answers.items():
            words = len(str(ans).strip().split()) if ans else 0
            if words < 50 or words > 300:
                raise HTTPException(status_code=422, detail=f"Answer for {qid} has {words} words. Must be between 50 and 300.")

    # Convert dict to model for evaluator
    questions_model = GeneratedQuestions(**questions_json)

    # Call evaluator
    eval_result = await evaluate_attempt(
        round_type=round_type,
        questions=questions_model, 
        student_answers=student_answers,
        jd_context=drive_info.get("job_description"), # Schema uses job_description
        student_id=student_id,
        round_id=id
    )

    # Set submitted_at
    db.table("attempts").update({
        "answers_json": student_answers,
        "score": eval_result.score,
        "feedback": eval_result.dict(),
        "submitted_at": datetime.now(timezone.utc).isoformat()
    }).eq("student_id", student_id).eq("round_id", id).execute()

    action = await handle_post_evaluation(
        user_id=user_id,
        student_id=student_id,
        drive_id=drive_id,
        round_id=id,
        score=eval_result.score,
        db=db,
        ws_manager=manager
    )

    return {
        "message": "Evaluation completed",
        "score": eval_result.score,
        "feedback": eval_result.dict(),
        "action": action
    }

@router.post("/{id}/run_code")
async def run_code_tests(id: str, payload: dict):
    from fastapi import HTTPException
    from utils.judge0 import run_all_tests
    
    db = get_supabase()
    
    # 1. Extract payloads
    code = payload.get("code")
    language_id = payload.get("language_id", 71)
    
    if not code:
        raise HTTPException(status_code=400, detail="No code provided")

    # 2. Fetch the round and its question config
    res = db.table("rounds").select("config").eq("id", id).single().execute()
    if not res.data or "config" not in res.data:
        raise HTTPException(status_code=404, detail="Round configuration not found")
        
    config = res.data["config"]
    cq = config.get("coding_question")
    if not cq or "test_cases" not in cq:
        raise HTTPException(status_code=404, detail="Coding question test cases not found")

    # 3. Filter test cases down to visible ones only!
    all_tests = cq["test_cases"]
    visible_tests = [tc for tc in all_tests if not tc.get("is_hidden", False)]
    
    if not visible_tests:
        # Fallback to examples if no test cases are marked visible
        visible_tests = []
        for ex in cq.get("examples", []):
            visible_tests.append({"input": ex.get("input", ""), "expected": ex.get("output", "")})

    # 4. Run tests against Judge0
    judge_results = await run_all_tests(code, language_id, visible_tests)
    
    return judge_results
