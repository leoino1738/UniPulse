from fastapi import APIRouter, HTTPException, Depends
from typing import Annotated
from sqlmodel import Session
from models.base import get_session
from models.content import CourseMaterial
from services.auth_service import get_current_user
from models.user import User

router = APIRouter()


@router.post("/test")
async def test_queue():
    try:
        from workers.processing_worker import enqueue, ping_job
        job = enqueue(ping_job, "hello from the queue!")
        return {"job_id": job.id, "status": job.get_status()}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Queue unavailable: {e}")


@router.get("/test/{job_id}")
async def get_job_status(job_id: str):
    from rq.job import Job
    from redis import Redis
    from config import settings
    try:
        redis = Redis.from_url(settings.REDIS_URL)
        job = Job.fetch(job_id, connection=redis)
        return {
            "job_id": job.id,
            "status": job.get_status(),
            "result": job.result if job.is_finished else None,
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Job not found: {e}")


@router.get("/material/{material_id}/status")
async def get_material_status(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    material = db.get(CourseMaterial, material_id)
    if not material:
        raise HTTPException(status_code=404, detail="Material not found")
    return {
        "material_id": material.id,
        "status": material.processing_status,
        "stage": material.error_message if material.processing_status == "processing" else None,
        "error": material.error_message if material.processing_status == "failed" else None,
    }
