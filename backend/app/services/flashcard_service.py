import json
import logging
from typing import Optional
from fastapi import HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from models.flashcard import FlashcardSet
from models.content import CourseMaterial, Summary
from services.ai.base_ai_service import call_ai, load_prompt
from services.ai.ai_config import MODELS

logger = logging.getLogger(__name__)


class Card(BaseModel):
    front: str
    back: str


class CardsResponse(BaseModel):
    cards: list[Card]


class FlashcardService:
    def __init__(self, db: Session):
        self.db = db

    def generate_from_material(self, user_id: int, course_id: int, material_id: int, count: int = 15) -> dict:
        """Generate flashcards from a material's notes/summary."""
        material = self.db.get(CourseMaterial, material_id)
        if not material:
            raise HTTPException(status_code=404, detail="Material not found")

        # Get content — prefer summary, fallback to extracted text
        content = ""
        summary = self.db.exec(
            select(Summary).where(Summary.material_id == material_id)
        ).first()
        if summary:
            content = summary.content or ""
            if summary.key_concepts:
                try:
                    concepts = json.loads(summary.key_concepts) if isinstance(summary.key_concepts, str) else summary.key_concepts
                    content += "\n\nKey concepts: " + ", ".join(concepts)
                except (json.JSONDecodeError, TypeError):
                    pass

        if not content and material.extracted_text:
            content = material.extracted_text[:4000]

        if not content:
            raise HTTPException(status_code=400, detail="No content available for this material")

        # Generate via AI
        result = call_ai(
            system_prompt="""You are an expert study coach creating flashcards for university students.
Create clear, concise flashcards that test understanding — not just recall.

Rules:
- Front: a focused question or prompt (1-2 sentences max)
- Back: a clear, complete answer (2-4 sentences)
- Mix question types: definitions, comparisons, applications, examples
- Avoid yes/no questions
- Cover the most important concepts first
- Respond ONLY with valid JSON""",
            user_prompt=f"""Create exactly {count} flashcards from this content:

{content[:4000]}

Return JSON: {{"cards": [{{"front": "question", "back": "answer"}}]}}""",
            response_schema=CardsResponse,
            model=MODELS["fast"],
            max_tokens_key="questions",
        )

        cards = [{"front": c.front, "back": c.back} for c in result.cards[:count]]

        # Save to DB
        fset = FlashcardSet(
            user_id=user_id,
            course_id=course_id,
            material_id=material_id,
            title=f"Flashcards — {material.title}",
            cards=json.dumps(cards),
            card_count=len(cards),
        )
        self.db.add(fset)
        self.db.commit()
        self.db.refresh(fset)

        return {
            "id": fset.id,
            "title": fset.title,
            "card_count": fset.card_count,
            "cards": cards,
            "created_at": fset.created_at.isoformat(),
        }

    def list_sets(self, user_id: int, course_id: Optional[int] = None) -> list:
        stmt = select(FlashcardSet).where(FlashcardSet.user_id == user_id)
        if course_id:
            stmt = stmt.where(FlashcardSet.course_id == course_id)
        sets = self.db.exec(stmt.order_by(FlashcardSet.created_at.desc())).all()
        return [
            {
                "id": s.id,
                "title": s.title,
                "course_id": s.course_id,
                "material_id": s.material_id,
                "card_count": s.card_count,
                "created_at": s.created_at.isoformat(),
            }
            for s in sets
        ]

    def get_set(self, set_id: int, user_id: int) -> dict:
        fset = self.db.get(FlashcardSet, set_id)
        if not fset or fset.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")
        return {
            "id": fset.id,
            "title": fset.title,
            "course_id": fset.course_id,
            "card_count": fset.card_count,
            "cards": json.loads(fset.cards),
            "created_at": fset.created_at.isoformat(),
        }

    def delete_set(self, set_id: int, user_id: int) -> None:
        fset = self.db.get(FlashcardSet, set_id)
        if not fset or fset.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")
        self.db.delete(fset)
        self.db.commit()
