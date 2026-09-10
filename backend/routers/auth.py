import os
import sqlite3
import jwt
import time
import bcrypt
from typing import Optional
from fastapi import APIRouter, HTTPException, Response, Request, Depends, status
from pydantic import BaseModel, EmailStr

router = APIRouter()

DB_PATH = "optifi.db"
SECRET_KEY = os.getenv("JWT_SECRET") or "OPTIFI_SECRET_KEY_SUPER_SECURE_2026"
ALGORITHM = "HS256"
TOKEN_EXPIRE_SECONDS = 7 * 24 * 3600  # 7 days


# Database Initialization
def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            hashed_password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

# Initialize DB on module load
init_db()


# Pydantic Schemas
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: str


def hash_password(password: str) -> str:
    # Truncate to 72 bytes if needed for bcrypt security standard
    pw_bytes = password.encode('utf-8')[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pw_bytes, salt).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        pw_bytes = plain_password.encode('utf-8')[:72]
        hashed_bytes = hashed_password.encode('utf-8')
        return bcrypt.checkpw(pw_bytes, hashed_bytes)
    except Exception:
        return False

def create_jwt_token(user_id: int, email: str, name: str) -> str:
    payload = {
        "sub": str(user_id),
        "email": email,
        "name": name,
        "exp": int(time.time()) + TOKEN_EXPIRE_SECONDS,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def decode_jwt_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except Exception:
        return None


def get_current_user(request: Request) -> dict:
    token = request.cookies.get("optifi_token")
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token missing",
        )

    payload = decode_jwt_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token",
        )

    user_id = int(payload["sub"])
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, email FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    return {"id": row[0], "name": row[1], "email": row[2]}


@router.post("/signup")
def signup(req: SignupRequest, response: Response):
    name = req.name.strip()
    email = req.email.strip().lower()
    password = req.password

    if not name or not email or len(password) < 6:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 6 characters long.",
        )

    hashed_pw = hash_password(password)

    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO users (name, email, hashed_password) VALUES (?, ?, ?)",
            (name, email, hashed_pw),
        )
        user_id = cursor.lastrowid
        conn.commit()
        conn.close()
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=400,
            detail="An account with this email address already exists.",
        )

    token = create_jwt_token(user_id, email, name)
    response.set_cookie(
        key="optifi_token",
        value=token,
        httponly=True,
        samesite="lax",
        max_age=TOKEN_EXPIRE_SECONDS,
        path="/",
    )

    return {
        "status": "success",
        "user": {"id": user_id, "name": name, "email": email},
        "token": token,
    }


@router.post("/login")
def login(req: LoginRequest, response: Response):
    email = req.email.strip().lower()
    password = req.password

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, email, hashed_password FROM users WHERE email = ?", (email,))
    row = cursor.fetchone()
    conn.close()

    if not row or not verify_password(password, row[3]):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password. Please check your credentials.",
        )

    user_id, name, user_email = row[0], row[1], row[2]
    token = create_jwt_token(user_id, user_email, name)

    response.set_cookie(
        key="optifi_token",
        value=token,
        httponly=True,
        samesite="lax",
        max_age=TOKEN_EXPIRE_SECONDS,
        path="/",
    )

    return {
        "status": "success",
        "user": {"id": user_id, "name": name, "email": user_email},
        "token": token,
    }


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key="optifi_token", path="/")
    return {"status": "success", "message": "Successfully logged out."}


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {"status": "success", "user": current_user}
