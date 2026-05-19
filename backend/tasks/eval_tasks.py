from tasks.celery_app import celery_app
from database import get_supabase

@celery_app.task(bind=True, name="tasks.generate_summary", max_retries=2)
def generate_summary_task(self, student_id: str, drive_id: str):
    try:
        from agents.evaluator import generate_ai_summary
        from models.ai_models import RoundEvaluation
        db = get_supabase()

        attempts = (db.table("attempts")
            .select("*, rounds(type, name, round_number)")
            .eq("student_id", student_id)
            .eq("drive_id", drive_id)
            .execute().data)

        student = (db.table("students")
            .select("*, users(name)")
            .eq("id", student_id)
            .single().execute().data)

        drive = db.table("drives").select("jd_text").eq("id", drive_id).single().execute().data

        evals = []
        for a in attempts:
            evals.append(type("Eval", (), {
                "round_type": a["rounds"]["type"],
                "score": a["score"] or 0,
                "strengths": (a.get("ai_feedback") or {}).get("strengths", []),
                "weaknesses": (a.get("ai_feedback") or {}).get("weaknesses", [])
            })())

        summary = generate_ai_summary(
            all_round_evaluations=evals,
            student_name=student["users"]["name"],
            student_college=student.get("college", ""),
            jd_context=drive["jd_text"][:300]
        )

        # Check existing decision
        existing = db.table("decisions").select("result").eq("drive_id", drive_id).eq("student_id", student_id).execute().data
        current_result = "pending"
        if existing and existing[0].get("result") in ["hire", "reject"]:
            current_result = existing[0]["result"]

        db.table("decisions").upsert({
            "drive_id": drive_id,
            "student_id": student_id,
            "ai_summary": summary["summary_paragraph"],
            "ai_verdict": summary["verdict"],
            "result": current_result
        }).execute()

        return {"status": "success"}

    except Exception as exc:
        raise self.retry(exc=exc, countdown=30)
