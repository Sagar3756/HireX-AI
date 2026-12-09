
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Literal
from datetime import datetime, timedelta, timezone
from psycopg.rows import dict_row
import hashlib
import secrets
import hmac

from database import get_connection

app = FastAPI(title="HireX-AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------- PASSWORD SECURITY ----------------
def create_password_hash(password: str):
    salt = secrets.token_bytes(16)
    hashed = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, 310000
    )
    return salt.hex() + ":" + hashed.hex()


def verify_password(password: str, stored_hash: str):
    try:
        salt_hex, hash_hex = stored_hash.split(":")
        salt = bytes.fromhex(salt_hex)
        expected_hash = bytes.fromhex(hash_hex)

        actual_hash = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt, 310000
        )

        return hmac.compare_digest(actual_hash, expected_hash)
    except (ValueError, AttributeError):
        return False

def verify_password(password: str, stored_hash: str):
    try:
        salt_hex, hash_hex = stored_hash.split(":")

        salt = bytes.fromhex(salt_hex)
        expected_hash = bytes.fromhex(hash_hex)

        actual_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode(),
            salt,
            310000
        )

        return hmac.compare_digest(actual_hash, expected_hash)

    except (ValueError, AttributeError):
        return False



def verify_password(password: str, stored_hash: str):
    try:
        salt_hex, hash_hex = stored_hash.split(":")
        salt = bytes.fromhex(salt_hex)

        new_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode(),
            salt,
            310000
        )

        return hmac.compare_digest(new_hash.hex(), hash_hex)
    except (ValueError, TypeError):
        return False


# ---------------- DATABASE INITIALIZATION ----------------

def initialize_database():
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id)
                    ON DELETE CASCADE,
                token_hash TEXT UNIQUE NOT NULL,
                expires_at TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS admin_audit_logs (
                id SERIAL PRIMARY KEY,
                admin_id INTEGER NOT NULL REFERENCES users(id),
                action VARCHAR(100) NOT NULL,
                target_user_id INTEGER REFERENCES users(id),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)


initialize_database()


# ---------------- REQUEST MODELS ----------------

class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    role: Literal["Student", "Company", "Admin"]
    identifier: str
    password: str


class CreateAccountRequest(BaseModel):
    full_name: str
    username: str
    email: EmailStr
    role: Literal["Company", "Admin"]
    password: str


class ChangePasswordRequest(BaseModel):
    new_password: str

class CreateCompanyRequest(BaseModel):
    full_name: str
    username: str
    email: EmailStr
    password: str


class UpdateCompanyRequest(BaseModel):
    full_name: str
    username: str
    email: EmailStr


# ---------------- SESSION MANAGEMENT ----------------

def create_session(user_id: int):
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    expires_at = (
        datetime.now(timezone.utc) + timedelta(hours=12)
    ).replace(tzinfo=None)

    with get_connection() as conn:
        conn.execute("""
            INSERT INTO sessions (user_id, token_hash, expires_at)
            VALUES (%s, %s, %s)
        """, (user_id, token_hash, expires_at))

    return token


def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Please log in first."
        )

    token = authorization.split(" ", 1)[1].strip()
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    with get_connection() as conn:
        conn.row_factory = dict_row

        user = conn.execute("""
            SELECT
                u.id, u.full_name, u.email, u.username,
                u.role, u.must_change_password, u.is_active
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = %s
              AND s.expires_at > CURRENT_TIMESTAMP
        """, (token_hash,)).fetchone()

    if not user or not user["is_active"]:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session."
        )

    return user


def require_admin(authorization: str = Header(None)):
    user = get_current_user(authorization)

    if user["role"] != "Admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required."
        )

    return user


# ---------------- HOME ----------------

@app.get("/")
def home():
    return {"message": "HireX-AI PostgreSQL backend is running"}


# ---------------- JOBS ----------------

@app.get("/api/jobs")
def get_jobs():
    return [
        {
            "id": 1,
            "title": "Python Developer",
            "company": "Tech Solutions",
            "location": "Pune"
        },
        {
            "id": 2,
            "title": "Frontend Developer",
            "company": "Creative Labs",
            "location": "Mumbai"
        }
    ]


# ---------------- STUDENT REGISTRATION ----------------

@app.post("/api/register")
def register(user: RegisterRequest):

    if not user.full_name.strip():
        raise HTTPException(
            status_code=400,
            detail="Full name is required."
        )

    if len(user.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters."
        )

    password_hash = create_password_hash(user.password)

    try:
        with get_connection() as conn:
            row = conn.execute("""
                INSERT INTO users
                    (full_name, email, password_hash, role)
                VALUES (%s, %s, %s, 'Student')
                RETURNING id
            """, (
                user.full_name.strip(),
                str(user.email).lower(),
                password_hash
            )).fetchone()

    except Exception as error:
        if getattr(error, "sqlstate", None) == "23505":
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists."
            )
        raise

    return {
        "message": "Student account created successfully.",
        "user_id": row[0],
        "role": "Student"
    }


# ---------------- LOGIN ----------------

@app.post("/api/login")
def login(user: LoginRequest):

    identifier = user.identifier.strip()

    with get_connection() as conn:
        conn.row_factory = dict_row

        if user.role == "Student":
            account = conn.execute("""
                SELECT *
                FROM users
                WHERE LOWER(email) = LOWER(%s)
                  AND role = 'Student'
            """, (identifier,)).fetchone()

        else:
            account = conn.execute("""
                SELECT *
                FROM users
                WHERE LOWER(username) = LOWER(%s)
                  AND role = %s
            """, (identifier, user.role)).fetchone()

    if not account or not verify_password(
        user.password,
        account["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect login credentials."
        )

    if not account["is_active"]:
        raise HTTPException(
            status_code=403,
            detail="Your account is inactive. Contact Admin."
        )

    token = create_session(account["id"])

    return {
        "message": "Login successful.",
        "session_token": token,
        "user_id": account["id"],
        "full_name": account["full_name"],
        "email": account["email"],
        "username": account["username"],
        "role": account["role"],
        "must_change_password": account["must_change_password"]
    }


# ---------------- CURRENT USER ----------------

@app.get("/api/me")
def current_user(authorization: str = Header(None)):
    user = get_current_user(authorization)

    return {
        "user_id": user["id"],
        "full_name": user["full_name"],
        "email": user["email"],
        "username": user["username"],
        "role": user["role"],
        "must_change_password": user["must_change_password"]
    }


# ---------------- CHANGE PASSWORD ----------------


@app.post("/api/change-password")
def change_password(
    request: ChangePasswordRequest,
    authorization: str = Header(None)
):
    user = get_current_user(authorization)

    if len(request.new_password) < 12:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 12 characters."
        )

    new_hash = create_password_hash(request.new_password)

    with get_connection() as conn:
        conn.execute("""
            UPDATE users
            SET password_hash = %s,
                must_change_password = FALSE
            WHERE id = %s
        """, (new_hash, user["id"]))

    return {"message": "Password changed successfully."}



# ---------------- ADMIN CREATES COMPANY OR ADMIN ----------------


@app.post("/api/admin/users")
def create_account(
    request: CreateAccountRequest,
    authorization: str = Header(None)
):
    admin = require_admin(authorization)

    if not request.full_name.strip():
        raise HTTPException(
            status_code=400,
            detail="Full name is required."
        )

    username = request.username.strip()

    if not username:
        raise HTTPException(
            status_code=400,
            detail="Username is required."
        )

    if len(request.password) < 12:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 12 characters."
        )

    password_hash = create_password_hash(request.password)

    try:
        with get_connection() as conn:
            row = conn.execute("""
                INSERT INTO users (
                    full_name,
                    username,
                    email,
                    password_hash,
                    role,
                    must_change_password,
                    is_active
                )
                VALUES (%s, %s, %s, %s, %s, FALSE, TRUE)
                RETURNING id
            """, (
                request.full_name.strip(),
                username,
                str(request.email).lower(),
                password_hash,
                request.role
            )).fetchone()

            conn.execute("""
                INSERT INTO admin_audit_logs
                    (admin_id, action, target_user_id)
                VALUES (%s, %s, %s)
            """, (
                admin["id"],
                "Created " + request.role + " account",
                row[0]
            ))

    except Exception as error:
        if getattr(error, "sqlstate", None) == "23505":
            raise HTTPException(
                status_code=409,
                detail="This username or email is already registered."
            )
        raise

    return {
        "message": request.role + " account created successfully.",
        "user_id": row[0],
        "username": username,
        "must_change_password": False
    }


# ---------------- LOGOUT ----------------

# ---------------- ADMIN: VIEW COMPANIES ----------------

@app.get("/api/admin/companies")
def get_companies(authorization: str | None = Header(default=None)):
    require_admin(authorization)

    with get_connection() as conn:
        conn.row_factory = dict_row

        companies = conn.execute("""
            SELECT id, full_name, username, email, is_active, created_at
            FROM users
            WHERE role = 'Company'
            ORDER BY id DESC
        """).fetchall()

    return {"companies": companies}


@app.post("/api/logout")
def logout(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="No active session."
        )

    token = authorization.split(" ", 1)[1].strip()
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    with get_connection() as conn:
        conn.execute("""
            DELETE FROM sessions
            WHERE token_hash = %s
        """, (token_hash,))

    return {"message": "Logged out successfully."}


from routers.student import router as student_router
app.include_router(student_router)

from routers.resume import router as resume_router
app.include_router(resume_router)

from routers.jobs import router as jobs_router
app.include_router(jobs_router)