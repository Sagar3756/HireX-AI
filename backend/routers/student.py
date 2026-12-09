
from fastapi import APIRouter, Depends, Header, HTTPException

from models.student import StudentProfileRequest
from services.student_service import (
    get_student_profile,
    save_student_profile
)

router = APIRouter(
    prefix="/api/student",
    tags=["Student Profile"]
)


def get_student_user(authorization: str | None = Header(default=None)):
    # Import here to avoid a circular import with main.py
    from main import get_current_user

    user = get_current_user(authorization)

    if user["role"] != "Student":
        raise HTTPException(
            status_code=403,
            detail="Only students can access this feature."
        )

    return user


@router.get("/profile")
def view_profile(user: dict = Depends(get_student_user)):
    profile = get_student_profile(user["id"])

    return {"profile": profile}


@router.put("/profile")
def update_profile(
    request: StudentProfileRequest,
    user: dict = Depends(get_student_user)
):
    profile_data = request.model_dump()

    profile = save_student_profile(
        user["id"],
        profile_data
    )

    return {
        "message": "Student profile saved successfully.",
        "profile": profile
    }
