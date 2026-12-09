
from pydantic import BaseModel, Field
from typing import Optional


class JobCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    company_name: str = Field(min_length=2, max_length=150)
    location: str = Field(min_length=2, max_length=150)
    job_type: str = Field(min_length=2, max_length=50)
    experience: str = Field(min_length=1, max_length=100)
    salary: Optional[str] = None
    skills: str = Field(min_length=1)
    description: str = Field(min_length=10)
    requirements: Optional[str] = None


class JobResponse(BaseModel):
    id: int
    title: str
    company_name: str
    location: str
    job_type: str
    experience: str
    salary: Optional[str] = None
    skills: str
    description: str
    requirements: Optional[str] = None
    created_at: Optional[str] = None
