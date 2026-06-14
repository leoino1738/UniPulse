import json
import logging
import random
from typing import Optional
from fastapi import HTTPException
from sqlalchemy import func
from sqlmodel import Session, select

from models.content import CourseMaterial, ProcessingStatus, Topic
from datetime import datetime, timezone

from models.exam import (
    ExamConfig,
    ExamSection,
    ExamSectionQuestionType,
    ExamSubmission,
    GeneratedExamPaper,
    SubmissionStatus,
)
from models.question import GeneratedQuestion, Difficulty, QuestionType

logger = logging.getLogger(__name__)

# Map from ExamSection question type to the GeneratedQuestion question type
_SECTION_TO_Q_TYPE: dict[ExamSectionQuestionType, QuestionType] = {
    ExamSectionQuestionType.MC: QuestionType.MULTIPLE_CHOICE,
    ExamSectionQuestionType.SHORT_ANSWER: QuestionType.SHORT_ANSWER,
    ExamSectionQuestionType.ESSAY: QuestionType.ESSAY,
}


class ExamService:
    def __init__(self, db: Session):
        self.db = db

    def create_config(
        self,
        user_id: int,
        course_id: int,
        name: str,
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
            name=name,
            total_marks=total_marks,
            duration_minutes=duration_minutes,
            difficulty_mix=json.dumps(mix),
            section_config=json.dumps(sections or []),
        )
        self.db.add(config)
        self.db.commit()
        self.db.refresh(config)

        for i, s in enumerate(sections or []):
            raw_type = s.get("question_type", ExamSectionQuestionType.MC)
            try:
                q_type = ExamSectionQuestionType(raw_type)
            except ValueError:
                q_type = ExamSectionQuestionType.MC

            section = ExamSection(
                exam_config_id=config.id,
                name=s.get("name", f"Section {i + 1}"),
                instructions=s.get("instructions", ""),
                question_type=q_type,
                marks=s.get("marks", 1),
                question_count=s.get("question_count", 10),
                weight=s.get("weight", 0.0),
                source_topic_ids=json.dumps(s.get("topic_ids", [])),
                order=i,
            )
            self.db.add(section)
        self.db.commit()
        return config

    def generate(self, config_id: int, user_id: int) -> dict:
        """Assemble the exam paper from the question pool."""
        config = self._get_config(config_id, user_id)
        previously_used = self._get_previously_used_ids(config.id)
        if previously_used:
            logger.info(f"Config {config.id}: {len(previously_used)} questions used in previous papers, will avoid overlap")
        paper = self._assemble_paper(config, previously_used_ids=previously_used)

        paper_number = self._next_paper_number(config.id)
        paper_row = GeneratedExamPaper(
            exam_config_id=config.id,
            paper_number=paper_number,
            questions=json.dumps(paper),
            model_answers=json.dumps(self._build_model_answers(paper)),
        )
        self.db.add(paper_row)
        self.db.flush()

        config.generated_paper = json.dumps(paper)
        config.status = "generated"
        self.db.add(config)
        self.db.commit()
        self.db.refresh(paper_row)

        return self._paper_detail_payload(paper_row, paper)

    def _calculate_topic_weights(self, topics: list[Topic]) -> dict[int, float]:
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
        q_type = _SECTION_TO_Q_TYPE.get(section.question_type)
        source_topic_ids = json.loads(section.source_topic_ids)
        target_count = max(section.question_count, 0)

        stmt = select(GeneratedQuestion).where(
            GeneratedQuestion.course_id == course_id,
            GeneratedQuestion.id.not_in(used_ids) if used_ids else True,
        )
        if q_type:
            stmt = stmt.where(GeneratedQuestion.question_type == q_type)

        all_questions = self.db.exec(stmt).all()

        # Essay sections: always generate fresh prompts
        if section.question_type == ExamSectionQuestionType.ESSAY:
            essay_questions = self._generate_essay_prompts(
                course_id=course_id,
                count=target_count,
                marks_per_question=section.marks,
            )
            return essay_questions[:target_count]

        if not all_questions:
            logger.warning(f"No questions found for section {section.name}, attempting gap fill")
            return self._generate_gap_questions(
                course_id=course_id,
                question_type=section.question_type,
                count=target_count,
                used_ids=used_ids,
            )

        def difficulty_weight(q: GeneratedQuestion) -> float:
            d = q.difficulty.value if hasattr(q.difficulty, 'value') else str(q.difficulty)
            return difficulty_mix.get(d, 0.33)

        def topic_weight(q: GeneratedQuestion) -> float:
            # Weight by source material — questions from materials with more
            # lecture time get higher weight
            if not topic_weights:
                return 1.0
            # Sum weights for topics belonging to this question's material
            material_weight = 0.0
            for topic_id, weight in topic_weights.items():
                if not source_topic_ids or topic_id in source_topic_ids:
                    material_weight += weight
            return max(material_weight, 0.1)

        weights = [difficulty_weight(q) * topic_weight(q) for q in all_questions]
        total_w = sum(weights)
        if total_w == 0:
            weights = [1.0] * len(all_questions)
            total_w = len(all_questions)
        weights = [w / total_w for w in weights]

        count = min(target_count, len(all_questions))
        selected = random.choices(all_questions, weights=weights, k=count * 3)
        seen: set[int] = set()
        unique: list[GeneratedQuestion] = []
        for q in selected:
            if q.id not in seen and q.id not in used_ids:
                seen.add(q.id)
                unique.append(q)
            if len(unique) >= count:
                break

        if len(unique) < target_count:
            missing = target_count - len(unique)
            logger.info(
                "Section %s underfilled (%d/%d), gap filling %d more questions",
                section.name,
                len(unique),
                target_count,
                missing,
            )
            filler = self._generate_gap_questions(
                course_id=course_id,
                question_type=section.question_type,
                count=missing,
                used_ids=used_ids.union(seen),
            )
            for q in filler:
                q_id = q.get("id")
                if q_id is not None and q_id in seen:
                    continue
                if q_id is not None:
                    seen.add(q_id)
                unique.append(q)
                if len(unique) >= target_count:
                    break

        payload: list[dict] = []
        for q in unique:
            if isinstance(q, dict):
                payload.append({
                    "id": q.get("id"),
                    "question_text": q.get("question_text", ""),
                    "question_type": q.get("question_type", "short_answer"),
                    "difficulty": q.get("difficulty", "medium"),
                    "options": q.get("options"),
                    "correct_answer": q.get("correct_answer", ""),
                    "explanation": q.get("explanation"),
                    "marks": q.get("marks", section.marks),
                })
            else:
                payload.append({
                    "id": q.id,
                    "question_text": q.question_text,
                    "question_type": q.question_type.value if hasattr(q.question_type, 'value') else q.question_type,
                    "difficulty": q.difficulty.value if hasattr(q.difficulty, 'value') else q.difficulty,
                    "options": json.loads(q.options) if q.options else None,
                    "correct_answer": q.correct_answer,
                    "explanation": q.explanation,
                    "marks": section.marks,
                })
        return payload

    def _generate_gap_questions(self, course_id, question_type, count, used_ids):
        from services.question_generation_service import QuestionGenerationService
        from schemas.question_schemas import QuestionGenerationRequest
        material = self.db.exec(
            select(CourseMaterial).where(
                CourseMaterial.course_id == course_id,
                CourseMaterial.processing_status == ProcessingStatus.COMPLETED,
            )
        ).first()
        if not material:
            return []
        try:
            q_type_str = question_type.value if hasattr(question_type, 'value') else str(question_type)
            mapped = {"MC": "multiple_choice", "SHORT_ANSWER": "short_answer", "ESSAY": "essay"}
            q_type_str = mapped.get(q_type_str, q_type_str)
            from services.ai.question_generator import generate_exam_questions
            ai_questions = generate_exam_questions(
                content=(material.extracted_text or "")[:6000],
                question_type=q_type_str,
                count=count,
                difficulty="medium",
                section_name="Exam Section",
                marks_per_question=1,
            )
            # Save to DB
            from schemas.question_schemas import QuestionGenerationRequest
            from services.question_generation_service import QuestionGenerationService
            results = []
            for ai_q in ai_questions:
                from models.question import GeneratedQuestion, QuestionType, Difficulty
                try:
                    row = GeneratedQuestion(
                        course_id=course_id,
                        source_material_id=material.id,
                        question_text=ai_q.question_text,
                        question_type=QuestionType(ai_q.question_type),
                        difficulty=Difficulty(ai_q.difficulty),
                        options=json.dumps(ai_q.options) if ai_q.options else None,
                        correct_answer=ai_q.correct_answer,
                        explanation=ai_q.explanation,
                    )
                    self.db.add(row)
                    self.db.commit()
                    self.db.refresh(row)
                    if row.id in used_ids:
                        continue
                    results.append({
                        "id": row.id,
                        "question_text": row.question_text,
                        "question_type": row.question_type.value,
                        "difficulty": row.difficulty.value,
                        "options": json.loads(row.options) if row.options else None,
                        "correct_answer": row.correct_answer,
                        "explanation": row.explanation,
                        "marks": 1,
                        "generated_fresh": True,
                    })
                except Exception as inner_e:
                    logger.error(f"Failed to save gap question: {inner_e}")
            return results[:count]
        except Exception as e:
            logger.error(f"Gap filling failed: {e}")
            return []

    def _generate_essay_prompts(self, course_id, count, marks_per_question):
        from services.ai.base_ai_service import call_ai
        from services.ai.ai_config import MODELS
        from pydantic import BaseModel as PydanticBase
        materials = self.db.exec(
            select(CourseMaterial).where(
                CourseMaterial.course_id == course_id,
                CourseMaterial.processing_status == ProcessingStatus.COMPLETED,
            )
        ).all()
        combined_text = " ".join(
            m.extracted_text[:2000] for m in materials if m.extracted_text
        )[:6000]
        if not combined_text:
            return []
        try:
            from services.ai.question_generator import generate_exam_questions
            ai_questions = generate_exam_questions(
                content=combined_text,
                question_type="essay",
                count=count,
                difficulty="hard",
                section_name="Essay Section",
                marks_per_question=marks_per_question,
            )
            return [
                {
                    "id": None,
                    "question_text": q.question_text,
                    "question_type": "essay",
                    "difficulty": "hard",
                    "options": None,
                    "correct_answer": q.correct_answer,
                    "explanation": q.explanation,
                    "marks": marks_per_question,
                    "generated_fresh": True,
                }
                for q in ai_questions[:count]
            ]
        except Exception as e:
            logger.error(f"Essay generation failed: {e}")
            return []

    def _check_coverage(self, sections: list[dict], topics: list[Topic]) -> dict:
        total_questions = sum(len(s["questions"]) for s in sections)
        return {
            "total_questions": total_questions,
            "topics_available": len(topics),
            "sections": len(sections),
        }


    def _validate_paper(self, sections: list[dict], config) -> dict:
        warnings = []
        actual_marks = sum(
            len(s["questions"]) * s.get("marks", s.get("marks_per_question", 1))
            for s in sections
        )
        if abs(actual_marks - config.total_marks) > config.total_marks * 0.1:
            warnings.append(f"Total marks mismatch: expected {config.total_marks}, got {actual_marks}")
        all_ids = [q["id"] for s in sections for q in s["questions"] if q.get("id") is not None]
        if len(all_ids) != len(set(all_ids)):
            warnings.append("Duplicate questions detected")
        return {
            "valid": len(warnings) == 0,
            "warnings": warnings,
            "actual_marks": actual_marks,
            "expected_marks": config.total_marks,
        }

    def list_papers(self, config_id: int, user_id: int) -> list[dict]:
        config = self._get_config(config_id, user_id)
        rows = self.db.exec(
            select(GeneratedExamPaper)
            .where(GeneratedExamPaper.exam_config_id == config.id)
            .order_by(GeneratedExamPaper.created_at.desc(), GeneratedExamPaper.id.desc())
        ).all()
        return [self._paper_summary_payload(row, config) for row in rows]

    def get_paper(self, paper_id: int, user_id: int) -> dict:
        paper = self._get_paper(paper_id, user_id)
        payload = self._load_paper_payload(paper.questions)
        return self._paper_detail_payload(paper, payload)

    def get_config(self, config_id: int, user_id: int) -> dict:
        config = self.db.get(ExamConfig, config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")
        return {
            "id": config.id,
            "name": config.name,
            "course_id": config.course_id,
            "total_marks": config.total_marks,
            "duration_minutes": config.duration_minutes,
            "status": config.status,
            "difficulty_mix": json.loads(config.difficulty_mix),
            "paper": json.loads(config.generated_paper) if config.generated_paper else None,
        }

    def get_config_detail(self, config_id: int, user_id: int) -> dict:
        """Return config with its sections and generated paper."""
        config = self.db.get(ExamConfig, config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")

        sections = self.db.exec(
            select(ExamSection)
            .where(ExamSection.exam_config_id == config_id)
            .order_by(ExamSection.order)
        ).all()

        return {
            "id": config.id,
            "name": config.name,
            "course_id": config.course_id,
            "total_marks": config.total_marks,
            "duration_minutes": config.duration_minutes,
            "status": config.status,
            "created_at": config.created_at,
            "difficulty_mix": json.loads(config.difficulty_mix),
            "paper": json.loads(config.generated_paper) if config.generated_paper else None,
            "sections": [
                {
                    "id": s.id,
                    "exam_config_id": s.exam_config_id,
                    "name": s.name,
                    "instructions": s.instructions,
                    "question_type": s.question_type,
                    "marks": s.marks,
                    "question_count": s.question_count,
                    "weight": s.weight,
                    "order": s.order,
                }
                for s in sections
            ],
        }

    def update_config(
        self,
        config_id: int,
        user_id: int,
        name: Optional[str] = None,
        total_marks: Optional[int] = None,
        duration_minutes: Optional[int] = None,
        difficulty_mix: Optional[dict] = None,
        sections: Optional[list[dict]] = None,
    ) -> dict:
        """Update an exam config; if sections provided, replace them entirely."""
        config = self.db.get(ExamConfig, config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")

        if name is not None:
            config.name = name
        if total_marks is not None:
            config.total_marks = total_marks
        if duration_minutes is not None:
            config.duration_minutes = duration_minutes
        if difficulty_mix is not None:
            config.difficulty_mix = json.dumps(difficulty_mix)

        if sections is not None:
            # Replace all sections
            existing = self.db.exec(
                select(ExamSection).where(ExamSection.exam_config_id == config_id)
            ).all()
            for s in existing:
                self.db.delete(s)
            self.db.flush()

            for i, s in enumerate(sections):
                raw_type = s.get("question_type", ExamSectionQuestionType.MC)
                try:
                    q_type = ExamSectionQuestionType(raw_type)
                except ValueError:
                    q_type = ExamSectionQuestionType.MC

                self.db.add(ExamSection(
                    exam_config_id=config.id,
                    name=s.get("name", f"Section {i + 1}"),
                    instructions=s.get("instructions", ""),
                    question_type=q_type,
                    marks=s.get("marks", 1),
                    question_count=s.get("question_count", 10),
                    weight=s.get("weight", 0.0),
                    source_topic_ids=json.dumps(s.get("topic_ids", [])),
                    order=i,
                ))

        self.db.add(config)
        self.db.commit()
        self.db.refresh(config)
        return self.get_config_detail(config_id, user_id)

    def delete_config(self, config_id: int, user_id: int) -> None:
        config = self.db.get(ExamConfig, config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")

        sections = self.db.exec(
            select(ExamSection).where(ExamSection.exam_config_id == config_id)
        ).all()
        for s in sections:
            self.db.delete(s)

        self.db.delete(config)
        self.db.commit()

    def list_configs(self, user_id: int, course_id: Optional[int] = None) -> list:
        stmt = select(ExamConfig).where(ExamConfig.user_id == user_id)
        if course_id:
            stmt = stmt.where(ExamConfig.course_id == course_id)
        configs = self.db.exec(stmt.order_by(ExamConfig.created_at.desc())).all()
        return [
            {
                "id": c.id,
                "name": c.name,
                "course_id": c.course_id,
                "status": c.status,
                "total_marks": c.total_marks,
                "duration_minutes": c.duration_minutes,
                "created_at": c.created_at,
            }
            for c in configs
        ]

    def _get_config(self, config_id: int, user_id: int) -> ExamConfig:
        config = self.db.get(ExamConfig, config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Exam config not found")
        return config

    def _get_paper(self, paper_id: int, user_id: int) -> GeneratedExamPaper:
        paper = self.db.get(GeneratedExamPaper, paper_id)
        if not paper:
            raise HTTPException(status_code=404, detail="Exam paper not found")
        config = self.db.get(ExamConfig, paper.exam_config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Exam paper not found")
        return paper

    def _assemble_paper(self, config: ExamConfig, previously_used_ids: set[int] | None = None) -> dict:
        difficulty_mix = json.loads(config.difficulty_mix)

        materials = self.db.exec(
            select(CourseMaterial).where(
                CourseMaterial.course_id == config.course_id,
                CourseMaterial.processing_status == ProcessingStatus.COMPLETED,
            )
        ).all()

        if not materials:
            raise HTTPException(status_code=400, detail="No processed materials found for this course")

        material_ids = [m.id for m in materials]

        topics = self.db.exec(
            select(Topic).where(Topic.material_id.in_(material_ids))
        ).all()

        topic_weights = self._calculate_topic_weights(topics)

        sections = self.db.exec(
            select(ExamSection)
            .where(ExamSection.exam_config_id == config.id)
            .order_by(ExamSection.order)
        ).all()

        assembled_sections = []
        all_used_ids: set[int] = set(previously_used_ids or set())
        if all_used_ids:
            # Check if we have enough questions to avoid all overlaps
            total_needed = sum(s.question_count for s in sections)
            available = self.db.exec(
                select(func.count(GeneratedQuestion.id)).where(
                    GeneratedQuestion.course_id == config.course_id,
                    GeneratedQuestion.id.not_in(all_used_ids) if all_used_ids else True,
                )
            ).one()
            if available < total_needed:
                logger.warning(
                    f"Config {config.id}: only {available} fresh questions available but {total_needed} needed. "
                    f"Some overlap with previous papers is expected."
                )
                # Allow overlap by clearing some old IDs
                all_used_ids = set()

        for section in sections:
            questions = self._assemble_section(
                section=section,
                course_id=config.course_id,
                topic_weights=topic_weights,
                difficulty_mix=difficulty_mix,
                used_ids=all_used_ids,
            )
            all_used_ids.update(q["id"] for q in questions if q.get("id") is not None)

            section.questions = json.dumps([q["id"] for q in questions])
            self.db.add(section)

            assembled_sections.append({
                "section_id": section.id,
                "name": section.name,
                "instructions": section.instructions,
                "question_type": section.question_type,
                "marks": section.marks,
                "questions": questions,
            })

        return {
            "exam_id": config.id,
            "name": config.name,
            "total_marks": config.total_marks,
            "duration_minutes": config.duration_minutes,
            "sections": assembled_sections,
            "coverage": self._check_coverage(assembled_sections, topics),
            "validation": self._validate_paper(assembled_sections, config),
        }

    def _build_model_answers(self, paper: dict) -> dict[str, str]:
        answers: dict[str, str] = {}
        for section in paper.get("sections", []):
            for question in section.get("questions", []):
                question_id = question.get("id")
                if question_id is None:
                    continue
                answer = question.get("correct_answer")
                if answer is None:
                    continue
                answers[str(question_id)] = answer
        return answers


    def _get_previously_used_ids(self, config_id: int) -> set[int]:
        """Collect all question IDs used in previous papers for this config."""
        previous_papers = self.db.exec(
            select(GeneratedExamPaper).where(
                GeneratedExamPaper.exam_config_id == config_id
            )
        ).all()
        used_ids = set()
        for paper in previous_papers:
            try:
                paper_data = json.loads(paper.questions)
                for section in paper_data.get('sections', []):
                    for q in section.get('questions', []):
                        if q.get('id') is not None:
                            used_ids.add(q['id'])
            except (json.JSONDecodeError, TypeError):
                continue
        return used_ids

    def _next_paper_number(self, config_id: int) -> int:
        max_number = self.db.exec(
            select(func.max(GeneratedExamPaper.paper_number)).where(
                GeneratedExamPaper.exam_config_id == config_id
            )
        ).one()
        return (max_number or 0) + 1

    def _load_paper_payload(self, raw_payload: str | None) -> dict:
        if not raw_payload:
            return {}
        try:
            payload = json.loads(raw_payload)
        except json.JSONDecodeError:
            return {}
        return payload if isinstance(payload, dict) else {}

    def _paper_detail_payload(self, paper: GeneratedExamPaper, payload: dict) -> dict:
        return {
            "paper_id": paper.id,
            "exam_config_id": paper.exam_config_id,
            "paper_number": paper.paper_number,
            "created_at": paper.created_at,
            **payload,
        }

    def submit(self, paper_id: int, user_id: int, answers: dict) -> ExamSubmission:
        # Marker integration seam (Tvisha, Week 10). Pick ONE pattern:
        #   1. Sync — call ExamMarkerService(self.db).mark(submission) below before return.
        #   2. Async — enqueue an RQ task mark_submission(submission.id) here.
        #   3. Separate endpoint — POST /api/exams/submission/{id}/mark calls mark().
        # All three rely on the returned ExamSubmission row carrying answers + paper_id.
        # Status transitions: SUBMITTED -> MARKED on success, SUBMITTED -> FAILED on error.
        paper = self.db.get(GeneratedExamPaper, paper_id)
        if not paper:
            raise HTTPException(status_code=404, detail="Exam paper not found")
        config = self.db.get(ExamConfig, paper.exam_config_id)
        if not config or config.user_id != user_id:
            raise HTTPException(status_code=404, detail="Exam paper not found")

        existing = self.db.exec(
            select(ExamSubmission).where(
                ExamSubmission.paper_id == paper_id,
                ExamSubmission.user_id == user_id,
            )
        ).first()
        if existing:
            raise HTTPException(status_code=409, detail="Already submitted")

        submission = ExamSubmission(
            user_id=user_id,
            paper_id=paper_id,
            answers=json.dumps(answers),
            submitted_at=datetime.now(timezone.utc),
            status=SubmissionStatus.SUBMITTED,
        )
        self.db.add(submission)
        self.db.commit()
        self.db.refresh(submission)
        return submission

    def get_submission(self, paper_id: int, user_id: int) -> dict:
        submission = self.db.exec(
            select(ExamSubmission).where(
                ExamSubmission.paper_id == paper_id,
                ExamSubmission.user_id == user_id,
            )
        ).first()
        if not submission:
            raise HTTPException(status_code=404, detail="Submission not found")

        marking_result = None
        if submission.marking_result:
            try:
                marking_result = json.loads(submission.marking_result)
            except json.JSONDecodeError:
                marking_result = None

        return {
            "submission_id": submission.id,
            "paper_id": submission.paper_id,
            "submitted_at": submission.submitted_at,
            "status": submission.status,
            "score": submission.score,
            "marking_result": marking_result,
            "marked_at": submission.marked_at,
        }

    def _paper_summary_payload(self, paper: GeneratedExamPaper, config: ExamConfig) -> dict:
        payload = self._load_paper_payload(paper.questions)
        coverage = payload.get("coverage") or {}
        return {
            "paper_id": paper.id,
            "exam_config_id": paper.exam_config_id,
            "paper_number": paper.paper_number,
            "created_at": paper.created_at,
            "name": payload.get("name", config.name),
            "total_marks": payload.get("total_marks", config.total_marks),
            "duration_minutes": payload.get("duration_minutes", config.duration_minutes),
            "total_questions": coverage.get("total_questions", 0),
        }
