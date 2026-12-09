
from database import get_connection
from psycopg.rows import dict_row


def calculate_job_match(user_id: int, job_id: int):
    """
    Calculate how closely a student's profile matches a job.
    Returns the score, matched skills and missing skills.
    """

    with get_connection() as conn:
        conn.row_factory = dict_row

        student = conn.execute("""
            SELECT
                education,
                course,
                graduation_year,
                skills
            FROM student_profiles
            WHERE user_id = %s
        """, (user_id,)).fetchone()

        job = conn.execute("""
            SELECT
                title,
                experience,
                skills,
                requirements,
                location,
                job_type
            FROM jobs
            WHERE id = %s AND is_active = TRUE
        """, (job_id,)).fetchone()

    if not student:
        return {"error": "Please complete your student profile first."}

    if not job:
        return {"error": "Job not found."}

    # Convert skills into comparable lowercase lists.
    student_skills = {
        skill.strip().lower()
        for skill in (student["skills"] or "").split(",")
        if skill.strip()
    }

    required_skills = {
        skill.strip().lower()
        for skill in (job["skills"] or "").split(",")
        if skill.strip()
    }

    matched_skills = sorted(student_skills & required_skills)
    missing_skills = sorted(required_skills - student_skills)

    # Skill score: 40 points.
    if required_skills:
        skill_score = (
            len(matched_skills) / len(required_skills)
        ) * 40
    else:
        skill_score = 40

    # Education score: 25 points.
    education_score = 0
    student_education = (student["education"] or "").lower()
    student_course = (student["course"] or "").lower()
    job_requirements = (job["requirements"] or "").lower()

    if student_education and job_requirements:
        if (
            student_education in job_requirements
            or student_course in job_requirements
        ):
            education_score = 25
        elif student_education or student_course:
            education_score = 12.5

    # Experience score: 15 points.
    # Detailed experience comparison will be added later.
    experience_score = 15 if not job["experience"] else 0

    # Additional profile skill score: 10 points.
    additional_score = min(
        max(len(student_skills) - len(required_skills), 0) * 2,
        10
    )

    # Preference score: 10 points.
    # This requires student location and job preferences,
    # which we will add to the profile in a later step.
    preference_score = 5

    total_score = round(
        skill_score
        + education_score
        + experience_score
        + additional_score
        + preference_score,
        2
    )

    return {
        "job_id": job_id,
        "job_title": job["title"],
        "match_score": min(total_score, 100),
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "skill_score": round(skill_score, 2),
        "education_score": round(education_score, 2),
        "experience_score": round(experience_score, 2),
        "additional_score": round(additional_score, 2),
        "preference_score": round(preference_score, 2)
    }


def get_recommended_jobs(user_id: int):
    """
    Find and rank active jobs for a student.
    Uses the existing matching engine.
    """

    from services.job_service import get_all_active_jobs

    jobs = get_all_active_jobs()
    recommendations = []

    for job in jobs:
        result = calculate_job_match(user_id, job["id"])

        if "error" in result:
            continue

        # Current engine has a maximum of 65
        # available points (skills 40 + education 25).
        percentage = round(
            (result["match_score"] / 65) * 100,
            2
        )

        job_data = dict(job)
        job_data["match_score"] = percentage
        job_data["matched_skills"] = result["matched_skills"]
        job_data["missing_skills"] = result["missing_skills"]

        recommendations.append(job_data)

    recommendations.sort(
        key=lambda item: item["match_score"],
        reverse=True
    )

    return recommendations
