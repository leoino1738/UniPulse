from unittest.mock import patch

from sqlmodel import select

from models.content import CourseMaterial, MaterialType, ProcessingStatus
from models.exam import GeneratedExamPaper


def _auth(client) -> None:
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "exam@uni.edu.au",
            "password": "securepassword",
            "name": "Exam Student",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", resp.cookies["access_token"])


def _create_course(client, code: str = "EXAM101") -> int:
    resp = client.post(
        "/api/courses/",
        json={
            "name": "Exam Course",
            "code": code,
            "university": "UNSW",
            "semester": "2026-T1",
        },
    )
    return resp.json()["id"]


def _seed_processed_material(db_session, course_id: int) -> None:
    db_session.add(
        CourseMaterial(
            course_id=course_id,
            title="Lecture Notes",
            type=MaterialType.PDF,
            file_url="https://example.com/lecture.pdf",
            processing_status=ProcessingStatus.COMPLETED,
            extracted_text="Graphs, trees, and complexity.",
        )
    )
    db_session.commit()


def test_exam_generate_persists_paper_and_allows_retrieval(client, db_session):
    _auth(client)
    course_id = _create_course(client)
    _seed_processed_material(db_session, course_id)

    config_resp = client.post(
        "/api/exams/config",
        json={
            "course_id": course_id,
            "name": "Mid-semester exam",
            "total_marks": 50,
            "duration_minutes": 90,
            "sections": [
                {
                    "name": "Section A",
                    "instructions": "Answer all questions",
                    "question_type": "MC",
                    "marks": 5,
                    "question_count": 1,
                    "weight": 100,
                    "topic_ids": [],
                }
            ],
        },
    )
    assert config_resp.status_code == 201
    config_id = config_resp.json()["id"]

    mock_questions = [
        {
            "id": 501,
            "question_text": "What is a graph?",
            "question_type": "multiple_choice",
            "difficulty": "medium",
            "options": ["A", "B", "C", "D"],
            "correct_answer": "A",
            "explanation": "Graphs connect vertices with edges.",
            "marks": 5,
        }
    ]

    with patch("services.exam_service.ExamService._calculate_topic_weights", return_value={}), \
         patch("services.exam_service.ExamService._assemble_section", return_value=mock_questions):
        generate_resp = client.post(f"/api/exams/{config_id}/generate")

    assert generate_resp.status_code == 200
    payload = generate_resp.json()
    assert payload["paper_id"] is not None
    assert payload["paper_number"] == 1
    assert payload["name"] == "Mid-semester exam"
    assert payload["sections"][0]["questions"][0]["question_text"] == "What is a graph?"

    saved_papers = db_session.exec(select(GeneratedExamPaper)).all()
    assert len(saved_papers) == 1
    assert saved_papers[0].exam_config_id == config_id

    list_resp = client.get(f"/api/exams/{config_id}/papers")
    assert list_resp.status_code == 200
    list_payload = list_resp.json()
    assert len(list_payload) == 1
    assert list_payload[0]["paper_id"] == payload["paper_id"]
    assert list_payload[0]["total_questions"] == 1

    detail_resp = client.get(f"/api/exams/paper/{payload['paper_id']}")
    assert detail_resp.status_code == 200
    detail_payload = detail_resp.json()
    assert detail_payload["paper_id"] == payload["paper_id"]
    assert detail_payload["paper_number"] == 1
    assert detail_payload["sections"][0]["questions"][0]["correct_answer"] == "A"
