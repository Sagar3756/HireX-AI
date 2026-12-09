
from fastapi import APIRouter, Depends, Header, HTTPException, Query

from services.matching_service import (
    calculate_job_match,
    get_recommended_jobs,
)

from services.job_service import (
    get_all_active_jobs,
    get_job_by_id,
    search_jobs,
)

router = APIRouter(
    prefix="/api/jobs",
    tags=["Student Job Opportunities"]
)


def get_student_user(authorization: str | None = Header(default=None)):
    from main import get_current_user

    user = get_current_user(authorization)

    if user["role"] != "Student":
        raise HTTPException(
            status_code=403,
            detail="Only students can access job opportunities."
        )

    return user


@router.get("/")
def list_jobs(
    user: dict = Depends(get_student_user)
):
    jobs = get_all_active_jobs()
    return {"jobs": jobs}


@router.get("/search")
def find_jobs(
    keyword: str = Query(default="", max_length=150),
    location: str = Query(default="", max_length=150),
    job_type: str = Query(default="", max_length=50),
    user: dict = Depends(get_student_user)
):
    jobs = search_jobs(keyword, location, job_type)
    return {"jobs": jobs}


# IMPORTANT: Keep recommendations BEFORE /{job_id}
@router.get("/recommendations")
def student_job_recommendations(
    user: dict = Depends(get_student_user)
):
    recommendations = get_recommended_jobs(user["id"])

    return {
        "message": "Personalized job recommendations generated successfully.",
        "total": len(recommendations),
        "recommendations": recommendations
    }


@router.get("/{job_id}/match")
def get_job_match(
    job_id: int,
    user: dict = Depends(get_student_user)
):
    result = calculate_job_match(user["id"], job_id)

    if "error" in result:
        raise HTTPException(
            status_code=404,
            detail=result["error"]
        )

    return {
        "message": "Job match calculated successfully.",
        "match": result
    }


@router.get("/{job_id}")
def view_job(
    job_id: int,
    user: dict = Depends(get_student_user)
):
    job = get_job_by_id(job_id)

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found or no longer available."
        )

    return {"job": job}
