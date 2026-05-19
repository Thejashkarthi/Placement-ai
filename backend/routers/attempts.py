from fastapi import APIRouter
from routers.websocket import manager

router = APIRouter(tags=["attempts"])

# Real DB schema (confirmed):
# registrations: id, drive_id, student_id, status, registered_at
# drives:        id, company_id, title, job_description, industry, status, created_at
# rounds:        id, drive_id, round_number, round_type, time_limit_minutes, passing_score, config, created_at
# attempts:      id, registration_id, round_id, student_id, drive_id, status, answers_json, score, feedback, started_at, submitted_at

async def handle_post_evaluation(
    user_id: str,
    student_id: str,
    drive_id: str,
    round_id: str,
    score: float,
    db,
    ws_manager
):
    try:
        round_info = db.table("rounds").select("*").eq("id", round_id).execute()
        round_info = round_info.data[0] if round_info.data else {}
    except Exception as e:
        print(f"Warning: could not fetch round_info: {e}")
        round_info = {}

    try:
        all_rounds = db.table("rounds").select("id, round_number").eq("drive_id", drive_id).order("round_number").execute().data or []
    except Exception as e:
        print(f"Warning: could not fetch all_rounds: {e}")
        all_rounds = []

    try:
        reg_res = db.table("registrations").select("id, status").eq("drive_id", drive_id).eq("student_id", student_id).execute()
        registration = reg_res.data[0] if reg_res.data else {}
    except Exception as e:
        print(f"Warning: could not fetch registration: {e}")
        registration = {}

    round_number = round_info.get("round_number", 1)
    is_last_round = (round_number == len(all_rounds)) if all_rounds else True
    # passing_score is the cutoff in the real schema
    cutoff = round_info.get("passing_score") or 0
    reg_id = registration.get("id")

    # DEV MODE: always treat as "open" mode (no strict elimination) since 'mode' column doesn't exist
    passed = score >= cutoff

    if is_last_round:
        if reg_id:
            try:
                db.table("registrations").update({"status": "completed"}).eq("id", reg_id).execute()
            except Exception as e:
                print(f"Warning: could not update registration to completed: {e}")
        await _trigger_ai_summary(student_id, drive_id, db)
        try:
            await ws_manager.send_to_user(user_id, {
                "type": "completed",
                "score": score,
                "message": f"All rounds complete! Final score: {score:.0f}/100."
            })
        except Exception:
            pass
        return {"action": "completed", "score": score, "passed": passed}

    else:
        next_num = round_number + 1
        next_round = next((r for r in all_rounds if r["round_number"] == next_num), None)

        if passed:
            try:
                await ws_manager.send_to_user(user_id, {
                    "type": "advanced",
                    "score": score,
                    "next_round_id": next_round["id"] if next_round else None,
                    "message": f"Round passed with {score:.0f}%! Proceed to next round."
                })
            except Exception:
                pass
            return {"action": "advanced", "score": score, "next_round_id": next_round["id"] if next_round else None}
        else:
            if reg_id:
                try:
                    db.table("registrations").update({"status": "eliminated"}).eq("id", reg_id).execute()
                except Exception as e:
                    print(f"Warning: could not update registration to eliminated: {e}")
            try:
                await ws_manager.send_to_user(user_id, {
                    "type": "eliminated",
                    "score": score,
                    "cutoff": cutoff,
                    "message": f"You scored {score:.0f}% but needed {cutoff}% to pass."
                })
            except Exception:
                pass
            return {"action": "eliminated", "score": score, "cutoff": cutoff}


async def _trigger_ai_summary(student_id: str, drive_id: str, db):
    try:
        from tasks.celery_app import celery_app
        celery_app.send_task("tasks.generate_summary", args=[student_id, drive_id])
    except Exception as e:
        print(f"Warning: AI summary task not triggered (Celery may not be running): {e}")
