from io import BytesIO
from types import SimpleNamespace
from unittest.mock import patch

from docx import Document
from fastapi.testclient import TestClient
from sqlmodel import select

from models.submission import AssignmentSubmission


def _auth(client: TestClient) -> None:
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "marker@uni.edu.au",
            "password": "securepassword",
            "name": "Marker",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", resp.cookies["access_token"])


def _create_course(client: TestClient) -> int:
    resp = client.post(
        "/api/courses/",
        json={
            "name": "Essay Writing",
            "code": "ENGL1000",
            "university": "UNSW",
            "semester": "2026-T1",
        },
    )
    return resp.json()["id"]


def _fake_feedback_result():
    return SimpleNamespace(
        overall_score=8.5,
        overall_comments="Strong overall draft.",
        criteria=[
            SimpleNamespace(
                criterion="argument",
                score=8,
                comments="Clear thesis.",
                suggestions="Sharpen the final claim.",
            ),
            SimpleNamespace(
                criterion="structure",
                score=9,
                comments="Good flow.",
                suggestions="Keep the conclusion tight.",
            ),
            SimpleNamespace(
                criterion="evidence",
                score=8,
                comments="Relevant sources.",
                suggestions="Add one counter-source.",
            ),
            SimpleNamespace(
                criterion="clarity",
                score=9,
                comments="Readable prose.",
                suggestions="Trim a few long sentences.",
            ),
        ],
    )


@patch("services.feedback_service.generate_feedback")
def test_submit_text_parses_document_structure(mock_generate, client: TestClient, db_session):
    _auth(client)
    course_id = _create_course(client)
    mock_generate.return_value = _fake_feedback_result()

    response = client.post(
        "/api/feedback/submit",
        data={
            "course_id": str(course_id),
            "title": "Assignment 1",
            "text_content": "Intro paragraph.\n\nBody paragraph one.\n\nConclusion paragraph.",
        },
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["document_structure"]["intro"] == ["Intro paragraph."]
    assert payload["document_structure"]["body"] == ["Body paragraph one."]
    assert payload["document_structure"]["conclusion"] == ["Conclusion paragraph."]
    assert payload["overall_score"] == 8.5

    submission = db_session.exec(select(AssignmentSubmission)).first()
    assert submission is not None
    assert "Intro paragraph." in submission.text_content

    _, kwargs = mock_generate.call_args
    assert kwargs["document_structure"]["intro"] == ["Intro paragraph."]


@patch("services.feedback_service.generate_feedback")
def test_submit_docx_parses_headings_into_sections(mock_generate, client: TestClient, db_session):
    _auth(client)
    course_id = _create_course(client)
    mock_generate.return_value = _fake_feedback_result()

    doc = Document()
    doc.add_heading("Introduction", level=1)
    doc.add_paragraph("This is the opening paragraph.")
    doc.add_heading("Main Discussion", level=1)
    doc.add_paragraph("This is the body paragraph.")
    doc.add_heading("Conclusion", level=1)
    doc.add_paragraph("This is the final paragraph.")

    buf = BytesIO()
    doc.save(buf)
    buf.seek(0)

    response = client.post(
        "/api/feedback/submit",
        data={
            "course_id": str(course_id),
            "title": "Assignment 2",
        },
        files={
            "file": (
                "assignment.docx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["document_structure"]["intro"] == ["This is the opening paragraph."]
    assert payload["document_structure"]["body"] == ["This is the body paragraph."]
    assert payload["document_structure"]["conclusion"] == ["This is the final paragraph."]

    submission = db_session.exec(select(AssignmentSubmission)).first()
    assert submission is not None
    assert "This is the opening paragraph." in submission.text_content
    assert "This is the body paragraph." in submission.text_content
    assert "This is the final paragraph." in submission.text_content
