
from database import get_connection
from psycopg.rows import dict_row


def get_student_profile(user_id: int):
    with get_connection() as conn:
        conn.row_factory = dict_row

        profile = conn.execute(
            """
            SELECT *
            FROM student_profiles
            WHERE user_id = %s
            """,
            (user_id,)
        ).fetchone()

    return profile


def save_student_profile(user_id: int, data: dict):
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO student_profiles (
                user_id, phone, date_of_birth, gender,
                education, college, course, graduation_year,
                skills, address, profile_summary
            )
            VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
            )
            ON CONFLICT (user_id)
            DO UPDATE SET
                phone = EXCLUDED.phone,
                date_of_birth = EXCLUDED.date_of_birth,
                gender = EXCLUDED.gender,
                education = EXCLUDED.education,
                college = EXCLUDED.college,
                course = EXCLUDED.course,
                graduation_year = EXCLUDED.graduation_year,
                skills = EXCLUDED.skills,
                address = EXCLUDED.address,
                profile_summary = EXCLUDED.profile_summary,
                updated_at = CURRENT_TIMESTAMP
            """,
            (
                user_id,
                data.get("phone"),
                data.get("date_of_birth"),
                data.get("gender"),
                data.get("education"),
                data.get("college"),
                data.get("course"),
                data.get("graduation_year"),
                data.get("skills"),
                data.get("address"),
                data.get("profile_summary")
            )
        )

    return get_student_profile(user_id)
