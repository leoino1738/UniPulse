import json
import logging
from sqlmodel import Session
from models.base import engine

# Import ALL models so SQLAlchemy can resolve all foreign keys and relationships
from models.user import User  # noqa: F401
from models.course import Course, CourseUnit  # noqa: F401
from models.content import (  # noqa: F401
    CourseMaterial,
    MaterialType,
    ProcessingStatus,
    Transcript,
    TranscriptSegment,
    Topic,
    Summary,
    Chunk,
    StudyNote,
)
from models.question import GeneratedQuestion, UserAttempt  # noqa: F401
from models.submission import (  # noqa: F401
    AssignmentSubmission,  # noqa: F401
    AssignmentFeedback,  # noqa: F401
    FeedbackCriteriaScore,  # noqa: F401
)

logger = logging.getLogger(__name__)


def _generate_summary_safe(db: Session, material_id: int) -> None:
    """Generate the AI executive summary. Best-effort: a summary failure must
    not fail the whole pipeline, so errors are logged and swallowed."""
    try:
        from services.content_service import ContentService

        ContentService(db).generate_summary(material_id)
    except Exception as e:
        db.rollback()
        logger.warning(f"Summary generation failed for material {material_id}: {e}")


def _set_stage(
    db: Session,
    material: CourseMaterial,
    stage: str,
    status: ProcessingStatus = ProcessingStatus.PROCESSING,
):
    material.processing_status = status
    if status == ProcessingStatus.PROCESSING:
        material.error_message = stage
    db.commit()
    logger.info(f"Material {material.id} — {stage}")


def process_material(material_id: int) -> None:
    with Session(engine) as db:
        material = db.get(CourseMaterial, material_id)
        if not material:
            logger.error(f"Material {material_id} not found")
            return

        try:
            is_audio = material.type == MaterialType.LECTURE_RECORDING

            if is_audio:
                _set_stage(db, material, "Downloading audio file...")
                from services.content_pipeline.audio_transcriber import transcribe

                _set_stage(db, material, "Transcribing audio...")
                transcript = transcribe(material.file_url, material.id, db)
                material.extracted_text = transcript.content
                db.commit()

                _set_stage(db, material, "Extracting topics...")
                from services.content_pipeline.topic_extractor import extract_topics

                extract_topics(material.id, transcript, db)

                _set_stage(db, material, "Generating summary...")
                _generate_summary_safe(db, material.id)

            else:
                _set_stage(db, material, "Extracting text...")
                text = _extract_text(material, db)
                material.extracted_text = text
                db.commit()

                _set_stage(db, material, "Chunking content...")
                from services.content_pipeline.chunker import chunk_text

                for i, chunk in enumerate(chunk_text(text, material.type)):
                    db.add(
                        Chunk(
                            material_id=material.id,
                            order_index=i,
                            title=chunk.title,
                            content=chunk.content,
                            source_slide_numbers=json.dumps(chunk.source_slide_numbers),
                        )
                    )
                db.commit()

                _set_stage(db, material, "Generating summary...")
                _generate_summary_safe(db, material.id)

            material.processing_status = ProcessingStatus.COMPLETED
            material.error_message = None
            db.commit()
            logger.info(f"Material {material_id} processed successfully")

        except Exception as e:
            logger.exception(f"Failed to process material {material_id}: {e}")
            try:
                db.rollback()
                material.processing_status = ProcessingStatus.FAILED
                material.error_message = str(e)[:500]
                db.commit()
            except Exception:
                pass


def _extract_text(material: CourseMaterial, db: Session) -> str:
    if material.type == MaterialType.PDF:
        from services.content_pipeline.pdf_parser import extract_pdf

        return extract_pdf(material.file_url)
    elif material.type == MaterialType.SLIDES:
        from services.content_pipeline.slide_parser import extract_slides

        return extract_slides(material.file_url)
    elif material.type == MaterialType.DOCX:
        from services.content_pipeline.docx_parser import extract_docx

        return extract_docx(material.file_url)
    elif material.type == MaterialType.IMAGE:
        from services.content_pipeline.image_parser import extract_image_text

        return extract_image_text(material.file_url)
    elif material.type == MaterialType.LECTURE_RECORDING:
        from services.content_pipeline.audio_transcriber import transcribe

        transcript = transcribe(material.file_url, material.id, db)
        return transcript.content
    return ""
