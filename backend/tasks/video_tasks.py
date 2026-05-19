from tasks.celery_app import celery_app
from agents.content_creator import generate_intro_video
from database import get_supabase
import os

@celery_app.task(bind=True, name="tasks.generate_video", max_retries=3)
def generate_video_task(self, drive_id: str, company_name: str, role_title: str, jd_text: str, research_json: str):
    try:
        # Instead of an actual video file, we now get the PPT presentation script JSON
        script_json = generate_intro_video(
            company_name=company_name,
            role_title=role_title,
            jd_text=jd_text,
            research_json=research_json,
            output_path="" # not used anymore
        )

        db = get_supabase()
        # We reuse the intro_video_url column to hold this rich JSON
        db.table("drives").update({"intro_video_url": script_json}).eq("id", drive_id).execute()

        return {"status": "success", "json_length": len(script_json)}

    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)
