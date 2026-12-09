
from pydantic import BaseModel, Field
from datetime import date
from typing import Optional


class StudentProfileRequest(BaseModel):
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    education: Optional[str] = None
    college: Optional[str] = None
    course: Optional[str] = None
    graduation_year: Optional[int] = Field(default=None, ge=1950, le=2100)
    skills: Optional[str] = None
    address: Optional[str] = None
    profile_summary: Optional[str] = None
