
from pathlib import Path
from uuid import uuid4

from database import get_connection
from psycopg.rows import dict_row


UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def generate_stored_filename(extension: str) -> str:
    return f"{uuid4().hex}{extension}"


def save_resume_file(stored_filename: str, file_bytes: bytes):
    file_path = UPLOAD_DIR / stored_filename
    file_path.write_bytes(file_bytes)
    return file_path


def get_resume_file_path(stored_filename: str) -> Path:
    return UPLOAD_DIR / stored_filename


def create_resume_record(
    user_id: int,
    original_filename: str,
    stored_filename: str,
    file_type: str,
    file_size: int
):
    with get_connection() as conn:
        conn.row_factory = dict_row

        resume = conn.execute(
            """
            INSERT INTO student_resumes (
                user_id,
                original_filename,
                stored_filename,
                file_type,
                file_size
            )
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, original_filename, file_type,
                      file_size, uploaded_at
            """,
            (
                user_id,
                original_filename,
                stored_filename,
                file_type,
                file_size
            )
        ).fetchone()

    return resume


def get_student_resumes(user_id: int):
    with get_connection() as conn:
        conn.row_factory = dict_row

        resumes = conn.execute(
            """
            SELECT id, original_filename, file_type,
                   file_size, uploaded_at
            FROM student_resumes
            WHERE user_id = %s
            ORDER BY uploaded_at DESC
            """,
            (user_id,)
        ).fetchall()

    return resumes


def get_resume_by_id(resume_id: int, user_id: int):
    with get_connection() as conn:
        conn.row_factory = dict_row

        resume = conn.execute(
            """
            SELECT *
            FROM student_resumes
            WHERE id = %s AND user_id = %s
            """,
            (resume_id, user_id)
        ).fetchone()

    return resume


def delete_resume_record(resume_id: int, user_id: int):
    with get_connection() as conn:
        conn.row_factory = dict_row

        resume = conn.execute(
            """
            DELETE FROM student_resumes
            WHERE id = %s AND user_id = %s
            RETURNING *
            """,
            (resume_id, user_id)
        ).fetchone()

    return resume
