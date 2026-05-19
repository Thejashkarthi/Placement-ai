from fastapi import APIRouter
from database import get_supabase
from routers.websocket import manager

router = APIRouter(tags=["decisions"])

@router.get("/drive/{driveId}")
async def get_decisions(driveId: str):
    db = get_supabase()
    res = db.table("decisions").select("*, students(*, users(name))").eq("drive_id", driveId).execute()
    return {"decisions": res.data}

@router.post("")
async def create_or_update_decision(payload: dict):
    from datetime import datetime, timezone
    db = get_supabase()
    
    drive_id = payload.get("drive_id")
    student_id = payload.get("student_id")
    result = payload.get("result") # 'hire' or 'reject'
    decided_by = payload.get("user_id")

    if not drive_id or not student_id or not result:
        return {"error": "Missing required fields (drive_id, student_id, result)"}

    # Check if a decision row already exists
    existing = db.table("decisions").select("id").eq("drive_id", drive_id).eq("student_id", student_id).execute()
    
    if existing.data:
        # Update existing
        db.table("decisions").update({
            "result": result,
            "decided_at": datetime.now(timezone.utc).isoformat()
        }).eq("id", existing.data[0]["id"]).execute()
    else:
        # Insert new
        db.table("decisions").insert({
            "drive_id": drive_id,
            "student_id": student_id,
            "result": result,
            "decided_at": datetime.now(timezone.utc).isoformat()
        }).execute()

    # Query user_id from the student mapping to send Websocket alert
    student_res = db.table("students").select("user_id").eq("id", student_id).execute()
    ws_user_id = student_res.data[0]["user_id"] if student_res.data else student_id

    if result == "hire":
        await manager.send_to_user(ws_user_id, {
            "type": "hired",
            "message": "Congratulations! You have been selected."
        })
    elif result == "reject":
        await manager.send_to_user(ws_user_id, {
            "type": "rejected",
            "message": "Thank you for participating. We will not be moving forward."
        })

    return {"message": f"Decision '{result}' successfully saved."}
