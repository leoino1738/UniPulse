import json
import logging
from sqlmodel import Session
from models.base import engine

from models.user import User
from models.course import Course, CourseUnit
from models.content import Chunk, CourseMaterial, ProcessingStatus, Summary
from models.question import GeneratedQuestion, UserAttempt
from models.submission import AssignmentSubmission, AssignmentFeedback, FeedbackCriteriaScore

logger = logging.getLogger(__name__)


def process_material(material_id: int) -> None:
    """Main pipeline: extract → summarise → mark complete."""
    with Session(engine) as db:
        material = db.get(CourseMaterial, material_id)
        if not material:
            logger.error(f"Material {material_id} not found")
            return

        material.processing_status = ProcessingStatus.PROCESSING
        db.commit()

        try:
            # Step 1: Extract text
            text = _extract_text(material, db)
            material.extracted_text = text
            db.commit()

            # Step 2: Chunk the extracted text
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

            # Step 3: AI summarisation (placeholder)
            summary_text = f"Summary for: {material.title}"  # TODO: call summariser
            db.add(Summary(material_id=material.id, content=summary_text))

            material.processing_status = ProcessingStatus.COMPLETED
            db.commit()
            logger.info(f"Material {material_id} processed successfully")

        except Exception as e:
            logger.exception(f"Failed to process material {material_id}: {e}")
            material.processing_status = ProcessingStatus.FAILED
            material.error_message = str(e)
            db.commit()


def _extract_text(material: CourseMaterial, db: Session) -> str:
    """Route to the correct extractor based on material type."""
    from models.content import MaterialType

    if material.type == MaterialType.PDF:
        from services.content_pipeline.pdf_parser import extract_pdf

        return extract_pdf(material.file_url)
    elif material.type == MaterialType.SLIDES:
        from services.content_pipeline.slide_parser import extract_slides

        return extract_slides(material.file_url)
    elif material.type == MaterialType.LECTURE_RECORDING:
        from services.content_pipeline.audio_transcriber import transcribe

        transcript = transcribe(material.file_url, material.id, db)
        return transcript.content
    return ""
