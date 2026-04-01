import logging

from redis import Redis
from rq import Queue

from config import settings

logger = logging.getLogger(__name__)

_redis = Redis.from_url(settings.REDIS_URL)
_queue = Queue(connection=_redis)


def enqueue_processing(material_id: int):
    """Queue a material for background processing after upload.

    Usage from the service layer:
        from workers.processing_worker import enqueue_processing
        enqueue_processing(material_id=42)

    The RQ worker (started via `rq worker --url redis://...`) will pick up
    the job and run services.content_pipeline.orchestrator.process_material().
    """
    from services.content_pipeline.orchestrator import process_material

    job = _queue.enqueue(process_material, material_id)
    logger.info(f"Enqueued processing for material {material_id} — job {job.id}")
    return job


def enqueue(func, *args, **kwargs):
    """Generic helper to enqueue any function as a background job.

    Usage from the service layer:
        from workers.processing_worker import enqueue
        enqueue(some_function, arg1, arg2, key=value)
    """
    job = _queue.enqueue(func, *args, **kwargs)
    logger.info(f"Enqueued {func.__name__} — job {job.id}")
    return job


# ── Test job — used to verify the queue works end-to-end ──


def ping_job(message: str = "pong") -> dict:
    """Simple job that returns a message. Use to verify the worker is running.

    Enqueue via:
        from workers.processing_worker import enqueue, ping_job
        job = enqueue(ping_job, "hello from the queue!")

    Or via the /api/queue/test endpoint.
    """
    logger.info(f"ping_job executed with message: {message}")
    return {"status": "ok", "message": message}
