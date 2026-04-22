from unittest.mock import patch, MagicMock

from workers.processing_worker import ping_job


def test_ping_job():
    """Verify the test job runs and returns expected output."""
    result = ping_job("test message")
    assert result["status"] == "ok"
    assert result["message"] == "test message"


def test_ping_job_default():
    """Verify default message works."""
    result = ping_job()
    assert result["message"] == "pong"


@patch("workers.processing_worker._queue")
def test_enqueue_processing(mock_queue):
    """Verify enqueue_processing puts a job on the queue."""
    mock_job = MagicMock()
    mock_job.id = "test-job-123"
    mock_queue.enqueue.return_value = mock_job

    from workers.processing_worker import enqueue_processing

    job = enqueue_processing(material_id=42)

    mock_queue.enqueue.assert_called_once()
    assert job.id == "test-job-123"


@patch("workers.processing_worker._queue")
def test_enqueue_generic(mock_queue):
    """Verify the generic enqueue helper works with any function."""
    mock_job = MagicMock()
    mock_job.id = "generic-job-456"
    mock_queue.enqueue.return_value = mock_job

    from workers.processing_worker import enqueue

    job = enqueue(ping_job, "hello")

    mock_queue.enqueue.assert_called_once_with(ping_job, "hello")
    assert job.id == "generic-job-456"
