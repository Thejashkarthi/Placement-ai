from fastapi import APIRouter

router = APIRouter(tags=["auth"])

@router.post("/register")
async def register(user: dict):
    from database import get_supabase
    db = get_supabase()

    from fastapi import HTTPException
    from datetime import datetime, timedelta, timezone
    import jwt
    
    email = user.get("email")
    password = user.get("password")
    role = user.get("role")
    name = user.get("name")
    
    if not all([email, password, role, name]):
        raise HTTPException(status_code=400, detail="Missing fields")
        
    if role not in ["company", "student"]:
        raise HTTPException(status_code=400, detail="Invalid role")
        
    # Insert user
    user_res = db.table("users").insert({
        "email": email,
        "password_hash": password, # In a real app, hash this
        "role": role,
        "name": name
    }).execute()
    
    new_user_id = user_res.data[0]["id"]
    
    if role == "company":
        db.table("companies").insert({
            "user_id": new_user_id,
            "company_name": name
        }).execute()
    else:
        db.table("students").insert({
            "user_id": new_user_id
        }).execute()
        
    token = jwt.encode({"user_id": new_user_id, "role": role, "exp": datetime.now(timezone.utc) + timedelta(days=1)}, "secret", algorithm="HS256")
    
    return {"token": token, "role": role, "user_id": new_user_id}

@router.post("/login")
async def login(credentials: dict):
    from database import get_supabase
    db = get_supabase()

    from fastapi import HTTPException
    from datetime import datetime, timedelta, timezone
    import jwt

    email = credentials.get("email")
    password = credentials.get("password")
    
    res = db.table("users").select("*").eq("email", email).execute()
    
    if not res.data or res.data[0]["password_hash"] != password:
        raise HTTPException(status_code=400, detail="Invalid credentials")
        
    user = res.data[0]
    token = jwt.encode({"user_id": user["id"], "role": user["role"], "exp": datetime.now(timezone.utc) + timedelta(days=1)}, "secret", algorithm="HS256")
    
    return {"token": token, "role": user["role"], "user_id": user["id"], "name": user["name"]}
