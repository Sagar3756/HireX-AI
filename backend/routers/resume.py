
from pathlib import Path

from fastapi import APIRouter, Depends, Header, HTTPException, UploadFile, File
from fastapi.responses import FileResponse

from services.resume_service import (
    generate_stored_filename,
    save_resume_file,
    get_resume_file_path,
    create_resume_record,
    get_student_resumes,
    get_resume_by_id,
    delete_resume_record
)

router = APIRouter(
    prefix="/api/student/resumes",
    tags=["Student Resume Management"]
)

MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_EXTENSIONS = {
    ".pdf": "PDF",
    ".docx": "DOCX"
}


def get_student_user(authorization: str | None = Header(default=None)):
    from main import get_current_user

    user = get_current_user(authorization)

    if user["role"] != "Student":
        raise HTTPException(
            status_code=403,
            detail="Only students can manage resumes."
        )

    return user


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    user: dict = Depends(get_student_user)
):
    original_filename = Path(file.filename or "").name
    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are allowed."
        )

    file_bytes = await file.read(MAX_FILE_SIZE + 1)

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty."
        )

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Resume must be 5 MB or smaller."
        )

    if extension == ".pdf" and not file_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid PDF."
        )

    if extension == ".docx" and not file_bytes.startswith(b"PK"):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid DOCX file."
        )

    stored_filename = generate_stored_filename(extension)

    try:
        save_resume_file(stored_filename, file_bytes)

        resume = create_resume_record(
            user_id=user["id"],
            original_filename=original_filename,
            stored_filename=stored_filename,
            file_type=ALLOWED_EXTENSIONS[extension],
            file_size=len(file_bytes)
        )

    except Exception:
        file_path = get_resume_file_path(stored_filename)

        if file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Unable to save the resume."
        )

    return {
        "message": "Resume uploaded successfully.",
        "resume": resume
    }


@router.get("/")
def list_resumes(user: dict = Depends(get_student_user)):
    resumes = get_student_resumes(user["id"])

    return {"resumes": resumes}


@router.get("/{resume_id}/download")
def download_resume(
    resume_id: int,
    user: dict = Depends(get_student_user)
):
    resume = get_resume_by_id(resume_id, user["id"])

    if not resume:
        raise HTTPException(
            status_code=404,
            detail="Resume not found."
        )

    file_path = get_resume_file_path(resume["stored_filename"])

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Resume file is missing from storage."
        )

    return FileResponse(
        path=file_path,
        filename=resume["original_filename"],
        media_type="application/octet-stream"
    )


@router.delete("/{resume_id}")
def delete_resume(
    resume_id: int,
    user: dict = Depends(get_student_user)
):
    resume = get_resume_by_id(resume_id, user["id"])

    if not resume:
        raise HTTPException(
            status_code=404,
            detail="Resume not found."
        )

    file_path = get_resume_file_path(resume["stored_filename"])

    deleted = delete_resume_record(resume_id, user["id"])

    if deleted and file_path.is_file():
        file_path.unlink()

    return {"message": "Resume deleted successfully."}
