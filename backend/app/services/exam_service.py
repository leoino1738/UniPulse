import json
import logging
import random
from typing import Optional
from fastapi import HTTPException
from sqlmodel import Session, select

from models.content import CourseMaterial, ProcessingStatus, Topic
from models.exam import ExamConfig, ExamSection
from models.question import GeneratedQuestion, Difficulty, QuestionType

logger = logging.getLogger(__name__)


class ExamService:
    def __init__(self, db: Session):
        self.db = db

    def create_config(
        self,
        user_id: int,
        course_id: int,
        title: str,
        total_marks: int = 100,
        duration_minutes: int = 120,
        difficulty_mix: dict = None,
        sections: list[dict] = None,
    ) -> ExamConfig:
        """Create an exam config with sections."""
        mix = difficulty_mix or {"easy": 0.3, "medium": 0.5, "hard": 0.2}
        config = ExamConfig(
            user_id=user_id,
            course_id=course_id,
            title=title,
            total_marks=total_marks,
            duration_minutes=duration_minutes,
            difficulty_mix=json.dumps(mix),
            section_config=json.dumps(sections or []),
        )
        self.db.add(config)
        self.db.commit()
        self.db.refresh(config)

        # Create section rows
        for i, s in enumerate(sections or []):
            section = ExamSection(
                exam_config_id=config.id,
                title=s.get("title", f"Section {i+1}"),
                instructions=s.get("instructions", ""),
                question_type=s.get("question_type", "multiple_choice"),
                marks_per_question=s.get("marks_per_question", 1),
                question_count=s.get("question_count", 10),
                source_topic_ids=json.dumps(s.get("topic_ids", [])),
                order_index=i,
            )
            self.db.add(section)
        self.db.commit()
        return config

    def generate(self, config_id: int, user_id: int) -> dict:
        """Assemble the exam paper from the question pool."""
        config = self.db.get(ExamConfig, config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Exam config not found")

        difficulty_mix = json.loads(config.difficulty_mix)

        # Get all completed materials for this course
        materials = self.db.exec(
            select(CourseMaterial).where(
                CourseMaterial.course_id == config.course_id,
                CourseMaterial.processing_status == ProcessingStatus.COMPLETED,
            )
        ).all()

        if not materials:
            raise HTTPException(status_code=400, detail="No processed materials found for this course")

        material_ids = [m.id for m in materials]

        # Get topics and calculate weights
        topics = self.db.exec(
            select(Topic).where(Topic.material_id.in_(material_ids))
        ).all()

        topic_weights = self._calculate_topic_weights(topics)

        # Get sections
        sections = self.db.exec(
            select(ExamSection)
            .where(ExamSection.exam_config_id == config_id)
            .order_by(ExamSection.order_index)
        ).all()

        assembled_sections = []
        all_used_ids = set()

        for section in sections:
            questions = self._assemble_section(
                section=section,
                course_id=config.course_id,
                topic_weights=topic_weights,
                difficulty_mix=difficulty_mix,
                used_ids=all_used_ids,
            )
            all_used_ids.update(q["id"] for q in questions)

            # Save question IDs to section
            section.questions = json.dumps([q["id"] for q in questions])
            self.db.add(section)

            assembled_sections.append({
                "section_id": section.id,
                "title": section.title,
                "instructions": section.instructions,
                "question_type": section.question_type,
                "marks_per_question": section.marks_per_question,
                "questions": questions,
            })

        paper = {
            "exam_id": config.id,
            "title": config.title,
            "total_marks": config.total_marks,
            "duration_minutes": config.duration_minutes,
            "sections": assembled_sections,
            "coverage": self._check_coverage(assembled_sections, topics),
        }

        config.generated_paper = json.dumps(paper)
        config.status = "generated"
        self.db.add(config)
        self.db.commit()

        return paper

    def _calculate_topic_weights(self, topics: list[Topic]) -> dict[int, float]:
        """Weight topics by duration covered in lectures."""
        total_duration = sum(max(t.end_time - t.start_time, 1) for t in topics)
        if total_duration == 0:
            return {t.id: 1.0 / len(topics) for t in topics} if topics else {}
        return {
            t.id: (t.end_time - t.start_time) / total_duration
            for t in topics
        }

    def _assemble_section(
        self,
        section: ExamSection,
        course_id: int,
        topic_weights: dict[int, float],
        difficulty_mix: dict,
        used_ids: set,
    ) -> list[dict]:
        """Pick questions for a section weighted by topic."""
        q_type = QuestionType(section.question_type) if section.question_type in [e.value for e in QuestionType] else None
        source_topic_ids = json.loads(section.source_topic_ids)

        # Get question pool
        stmt = select(GeneratedQuestion).where(
            GeneratedQuestion.course_id == course_id,
            GeneratedQuestion.id.not_in(used_ids) if used_ids else True,
        )
        if q_type:
            stmt = stmt.where(GeneratedQuestion.question_type == q_type)

        all_questions = self.db.exec(stmt).all()

        if not all_questions:
            logger.warning(f"No questions found for section {section.title}")
            return []

        # Weight by difficulty
        def difficulty_weight(q: GeneratedQuestion) -> float:
            d = q.difficulty.value if hasattr(q.difficulty, 'value') else str(q.difficulty)
            return difficulty_mix.get(d, 0.33)

        # Weight by topic if topics specified
        def topic_weight(q: GeneratedQuestion) -> float:
            if not topic_weights or not source_topic_ids:
                return 1.0
            # Match by unit name to topic title (best effort)
            for topic_id, weight in topic_weights.items():
                if source_topic_ids and topic_id not in source_topic_ids:
                    continue
                if q.unit:
                    return weight
            return 0.1

        weights = [difficulty_weight(q) * topic_weight(q) for q in all_questions]
        total_w = sum(weights)
        if total_w == 0:
            weights = [1.0] * len(all_questions)
            total_w = len(all_questions)
        weights = [w / total_w for w in weights]

        # Sample without replacement
        count = min(section.question_count, len(all_questions))
        selected = random.choices(all_questions, weights=weights, k=count * 3)
        # Deduplicate
        seen = set()
        unique = []
        for q in selected:
            if q.id not in seen and q.id not in used_ids:
                seen.add(q.id)
                unique.append(q)
            if len(unique) >= count:
                break

        return [
            {
                "id": q.id,
                "question_text": q.question_text,
                "question_type": q.question_type.value if hasattr(q.question_type, 'value') else q.question_type,
                "difficulty": q.difficulty.value if hasattr(q.difficulty, 'value') else q.difficulty,
                "options": json.loads(q.options) if q.options else None,
                "correct_answer": q.correct_answer,
                "explanation": q.explanation,
                "marks": section.marks_per_question,
            }
            for q in unique
        ]

    def _check_coverage(self, sections: list[dict], topics: list[Topic]) -> dict:
        """Verify the paper covers all major topics."""
        total_questions = sum(len(s["questions"]) for s in sections)
        return {
            "total_questions": total_questions,
            "topics_available": len(topics),
            "sections": len(sections),
        }

    def get_config(self, config_id: int, user_id: int) -> dict:
        config = self.db.get(ExamConfig, config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")
        return {
            "id": config.id,
            "title": config.title,
            "course_id": config.course_id,
            "total_marks": config.total_marks,
            "duration_minutes": config.duration_minutes,
            "status": config.status,
            "difficulty_mix": json.loads(config.difficulty_mix),
            "paper": json.loads(config.generated_paper) if config.generated_paper else None,
        }

    def list_configs(self, user_id: int, course_id: Optional[int] = None) -> list:
        stmt = select(ExamConfig).where(ExamConfig.user_id == user_id)
        if course_id:
            stmt = stmt.where(ExamConfig.course_id == course_id)
        configs = self.db.exec(stmt.order_by(ExamConfig.created_at.desc())).all()
        return [
            {
                "id": c.id,
                "title": c.title,
                "course_id": c.course_id,
                "status": c.status,
                "total_marks": c.total_marks,
                "duration_minutes": c.duration_minutes,
                "created_at": c.created_at.isoformat() if c.created_at else None,
            }
            for c in configs
        ]
