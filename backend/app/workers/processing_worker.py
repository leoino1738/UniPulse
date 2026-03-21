from redis import Redis
from rq import Queue

from config import settings

_redis = Redis.from_url(settings.REDIS_URL)
_queue = Queue(connection=_redis)


def enqueue_processing(material_id: int):
    """Queue a material for background processing after upload."""
    from services.content_pipeline.orchestrator import process_material

    _queue.enqueue(process_material, material_id)
