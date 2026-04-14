from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.course_schemas import (
    CourseCreateRequest,
    CourseDetailResponse,
    CourseResponse,
    CourseUnitCreateRequest,
    CourseUnitResponse,
)
from services.auth_service import get_current_user
from services.course_service import CourseService

router = APIRouter()


@router.post("/", response_model=CourseResponse, status_code=201)
async def create_course(
    request: CourseCreateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return CourseService(db).create_course(request, owner_id=current_user.id)


@router.get("/", response_model=list[CourseResponse])
async def list_courses(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return CourseService(db).list_courses(user_id=current_user.id)


@router.get("/{course_id}", response_model=CourseDetailResponse)
async def get_course(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return CourseService(db).get_course_detail(course_id, user_id=current_user.id)


@router.post("/{course_id}/units", response_model=CourseUnitResponse, status_code=201)
async def create_unit(
    course_id: int,
    request: CourseUnitCreateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return CourseService(db).create_unit(course_id, request, user_id=current_user.id)
