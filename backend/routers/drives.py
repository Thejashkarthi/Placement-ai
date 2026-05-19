from fastapi import APIRouter
from database import get_supabase
from agents.jd_analyzer import analyze_jd
from agents.web_research import research_hiring_patterns
from agents.round_designer import design_rounds
import json

router = APIRouter(tags=["drives"])
@router.post("/")
async def create_drive(data: dict):
    db = get_supabase()
    from agents.question_generator import generate_questions
    from tasks.video_tasks import generate_video_task

    jd_text = data.get("jd_text") or data.get("job_description")
    company_name = data.get("company_name")
    mode = data.get("mode", "strict")
    title = data.get("title", f"{company_name} Drive")
    stipend = data.get("stipend")
    location = data.get("location")
    seats = data.get("seats")

    user_id = data.get("user_id")
    if user_id:
        company_res = db.table("companies").select("id").eq("user_id", user_id).execute()
        company_id = company_res.data[0]["id"] if company_res.data else None
    else:
        company_id = None

    # a. Save drive to DB with status="draft"
    drive_insert = db.table("drives").insert({
        "company_id": company_id,
        "title": title,
        "job_description": jd_text,
        "industry": data.get("industry", "Technology"),
        "status": "draft"
    }).execute()
    drive_id = drive_insert.data[0]["id"]

    # b. Call jd_analyzer
    jd_analysis = analyze_jd(jd_text, company_name)
    
    # c. Call web_research
    research = research_hiring_patterns(jd_analysis, company_name)
    
    # d. Call round_designer
    design = design_rounds(jd_analysis, research, mode)

    # e. For each round
    created_rounds = []
    for rnd in design.rounds:
        # Call question_generator
        questions = generate_questions(jd_analysis, rnd)
        # Save round to rounds table
        round_insert = db.table("rounds").insert({
            "drive_id": drive_id,
            "round_number": rnd.round_number,
            "round_type": rnd.type,
            "time_limit_minutes": rnd.duration_mins,
            "passing_score": rnd.cutoff_percent,
            "config": questions.dict()
        }).execute()
        created_rounds.append(round_insert.data[0])

    # f. Save ai_round_suggestion to drives table (skipped as it's not in schema)

    # g. Trigger Celery task (for intro script generation)
    generate_video_task.delay(
        drive_id, 
        company_name, 
        jd_analysis.role_title, 
        jd_text, 
        research.model_dump_json()
    )

    # h. Return drive object with all rounds
    drive_obj = drive_insert.data[0]
    drive_obj["rounds"] = created_rounds

    return {
        "message": "Drive designed and created successfully",
        "drive": drive_obj,
        "design": design.dict()
    }

@router.get("/")
async def get_drives(status: str = None):
    db = get_supabase()
    query = db.table("drives").select("*, companies(company_name)").order("created_at", desc=True)
    if status:
        query = query.eq("status", status)
    res = query.execute()
    # Flatten company name into each drive object
    drives = []
    for d in res.data:
        company = d.pop("companies", None) or {}
        d["company_name"] = company.get("company_name", "Unknown Company")
        drives.append(d)
    return drives


@router.get("/company")
async def get_company_drives(user_id: str = None):
    db = get_supabase()
    if user_id:
        company_res = db.table("companies").select("id").eq("user_id", user_id).execute()
        if company_res.data:
            company_id = company_res.data[0]["id"]
            res = db.table("drives").select("*").eq("company_id", company_id).order("created_at", desc=True).execute()
            return res.data
    return []
@router.get("/{id}")
async def get_drive(id: str, user_id: str = None):
    db = get_supabase()
    
    # Fetch drive + company
    res = db.table("drives").select("*, companies(company_name)").eq("id", id).single().execute()
    drive_data = res.data or {}
    company = drive_data.pop("companies", None) or {}
    drive_data["company_name"] = company.get("company_name", "Unknown Company")
    
    # Fetch rounds
    rounds_res = db.table("rounds").select("*").eq("drive_id", id).order("round_number").execute()
    drive_data["rounds"] = rounds_res.data
    
    # Fetch registration if user_id is provided
    registration_data = None
    if user_id:
        student_res = db.table("students").select("id").eq("user_id", user_id).execute()
        if student_res.data:
            student_id = student_res.data[0]["id"]
            reg_res = db.table("registrations").select("*").eq("drive_id", id).eq("student_id", student_id).execute()
            if reg_res.data:
                registration_data = reg_res.data[0]
                
                # Dynamically calculate current_round based on attempts
                attempts_res = db.table("attempts").select("round_id, score").eq("student_id", student_id).eq("drive_id", id).execute()
                
                passed_round_numbers = []
                for atmpt in (attempts_res.data or []):
                    score = atmpt.get("score")
                    rnd_id = atmpt.get("round_id")
                    if score is not None:
                        # Find the round info
                        r_info = next((r for r in rounds_res.data if r["id"] == rnd_id), None)
                        if r_info and score >= (r_info.get("passing_score") or 0):
                            passed_round_numbers.append(r_info.get("round_number", 0))

                max_passed = max(passed_round_numbers) if passed_round_numbers else 0
                registration_data["current_round"] = max_passed + 1

                # Fetch company decision if it exists
                decision_res = db.table("decisions").select("result").eq("drive_id", id).eq("student_id", student_id).execute()
                if decision_res.data:
                    registration_data["decision"] = decision_res.data[0]["result"]
                else:
                    registration_data["decision"] = None

    return {"drive": drive_data, "registration": registration_data}

@router.patch("/{id}/launch")
async def launch_drive(id: str):
    db = get_supabase()
    res = db.table("drives").update({"status": "live"}).eq("id", id).execute()
    return {"message": "Drive launched", "drive": res.data}

@router.patch("/{id}/close")
async def close_drive(id: str):
    db = get_supabase()
    res = db.table("drives").update({"status": "closed"}).eq("id", id).execute()
    return {"message": "Drive closed", "drive": res.data}

@router.post("/{id}/register")
async def register_student(id: str, student_info: dict):
    from fastapi import HTTPException
    db = get_supabase()
    user_id = student_info.get("student_id")
    
    if not user_id:
        raise HTTPException(status_code=400, detail="student_id (user_id) is required")
    
    # Look up student profile; auto-create if missing (e.g. legacy accounts)
    student_res = db.table("students").select("id").eq("user_id", user_id).execute()
    if not student_res.data:
        # Auto-create student profile for users who registered before it was wired up
        new_student = db.table("students").insert({"user_id": user_id}).execute()
        student_id = new_student.data[0]["id"]
    else:
        student_id = student_res.data[0]["id"]
    
    # Check for duplicate registration
    existing = db.table("registrations").select("id").eq("drive_id", id).eq("student_id", student_id).execute()
    if existing.data:
        raise HTTPException(status_code=409, detail="You have already registered for this drive.")

    db.table("registrations").insert({
        "drive_id": id,
        "student_id": student_id,
        "status": "in_progress"
    }).execute()
    return {"message": "Student registered successfully"}

@router.get("/{id}/students")
async def get_drive_students(id: str):
    db = get_supabase()
    res = db.table("registrations").select("*, students(*, users(name))").eq("drive_id", id).execute()
    return {"registrations": res.data}
