
from database import get_connection
from psycopg.rows import dict_row


def get_all_active_jobs():
    with get_connection() as conn:
        conn.row_factory = dict_row

        jobs = conn.execute("""
            SELECT
                id, title, company_name, location,
                job_type, experience, salary, skills,
                description, requirements, created_at
            FROM jobs
            WHERE is_active = TRUE
            ORDER BY created_at DESC
        """).fetchall()

    return jobs


def get_job_by_id(job_id: int):
    with get_connection() as conn:
        conn.row_factory = dict_row

        job = conn.execute("""
            SELECT
                id, title, company_name, location,
                job_type, experience, salary, skills,
                description, requirements, created_at
            FROM jobs
            WHERE id = %s AND is_active = TRUE
        """, (job_id,)).fetchone()

    return job


def search_jobs(keyword: str = "", location: str = "", job_type: str = ""):
    query = """
        SELECT
            id, title, company_name, location,
            job_type, experience, salary, skills,
            description, requirements, created_at
        FROM jobs
        WHERE is_active = TRUE
    """

    params = []

    if keyword:
        query += """
            AND (
                title ILIKE %s
                OR company_name ILIKE %s
                OR skills ILIKE %s
            )
        """
        search_term = f"%{keyword}%"
        params.extend([search_term, search_term, search_term])

    if location:
        query += " AND location ILIKE %s"
        params.append(f"%{location}%")

    if job_type:
        query += " AND job_type ILIKE %s"
        params.append(job_type)

    query += " ORDER BY created_at DESC"

    with get_connection() as conn:
        conn.row_factory = dict_row
        jobs = conn.execute(query, params).fetchall()

    return jobs
