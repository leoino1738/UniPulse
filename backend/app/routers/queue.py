from fastapi import APIRouter, HTTPException

router = APIRouter()


@router.post("/test")
async def test_queue():
    """Enqueue a ping job to verify Redis + RQ worker are running.

    Returns the job ID. Poll /api/queue/test/{job_id} to check the result.
    """
    try:
        from workers.processing_worker import enqueue, ping_job

        job = enqueue(ping_job, "hello from the queue!")
        return {"job_id": job.id, "status": job.get_status()}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Queue unavailable: {e}")


@router.get("/test/{job_id}")
async def get_job_status(job_id: str):
    """Check the status and result of a queued job."""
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
