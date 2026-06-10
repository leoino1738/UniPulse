import base64
from unittest.mock import patch

from sqlmodel import select

from models.tutor import TutorChatMessage, TutorChatSession


def _auth(client) -> None:
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "tutor@uni.edu.au",
            "password": "securepassword",
            "name": "Tutor Student",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", resp.cookies["access_token"])


def _create_course(client) -> int:
    resp = client.post(
        "/api/courses/",
        json={
            "name": "Algorithms and Analysis",
            "code": "COMP123",
            "university": "UNSW",
            "semester": "2026-T1",
        },
    )
    return resp.json()["id"]


def test_tutor_chat_persists_and_reloads_session(client, db_session):
    _auth(client)
    course_id = _create_course(client)

    first = client.post(
        "/api/tutor/chat",
        json={
            "course_id": course_id,
            "message": "Can you explain binary search?",
            "style": "helpful",
            "history": [],
        },
    )

    assert first.status_code == 200
    first_payload = first.json()
    assert first_payload["used_course_context"] is False
    assert first_payload["session_id"] is not None

    sessions = client.get("/api/tutor/sessions", params={"course_id": course_id})
    assert sessions.status_code == 200
    sessions_payload = sessions.json()
    assert len(sessions_payload) == 1
    assert sessions_payload[0]["message_count"] == 2

    detail = client.get(f"/api/tutor/sessions/{first_payload['session_id']}")
    assert detail.status_code == 200
    detail_payload = detail.json()
    assert len(detail_payload["messages"]) == 2
    assert detail_payload["messages"][0]["role"] == "user"
    assert detail_payload["messages"][1]["role"] == "assistant"

    second = client.post(
        "/api/tutor/chat",
        json={
            "course_id": course_id,
            "message": "What about insertion sort?",
            "style": "helpful",
            "session_id": first_payload["session_id"],
            "history": [],
        },
    )

    assert second.status_code == 200
    second_payload = second.json()
    assert second_payload["session_id"] == first_payload["session_id"]

    sessions_after = client.get("/api/tutor/sessions", params={"course_id": course_id})
    assert sessions_after.status_code == 200
    assert sessions_after.json()[0]["message_count"] == 4

    messages = db_session.exec(
        select(TutorChatMessage).where(TutorChatMessage.session_id == first_payload["session_id"])
    ).all()
    assert len(messages) == 4
    sessions_in_db = db_session.exec(select(TutorChatSession)).all()
    assert len(sessions_in_db) == 1


def test_tutor_session_delete_removes_session_and_messages(client, db_session):
    _auth(client)
    course_id = _create_course(client)

    first = client.post(
        "/api/tutor/chat",
        json={
            "course_id": course_id,
            "message": "Explain recursion.",
            "style": "helpful",
            "history": [],
        },
    )

    session_id = first.json()["session_id"]
    delete = client.delete(f"/api/tutor/sessions/{session_id}")

    assert delete.status_code == 204
    assert db_session.exec(select(TutorChatSession)).all() == []
    assert db_session.exec(select(TutorChatMessage)).all() == []

    missing = client.get(f"/api/tutor/sessions/{session_id}")
    assert missing.status_code == 404


def test_tutor_chat_accepts_temporary_attachment(client, db_session):
    _auth(client)
    course_id = _create_course(client)

    mock_result = type(
        "MockTutorResult",
        (),
        {
            "answer": "Here is what the attachment shows.",
            "suggested_prompts": [
                "Explain the first section",
                "What is the main idea?",
                "Turn this into study notes",
            ],
        },
    )()

    attachment_payload = {
        "file_name": "notes.txt",
        "mime_type": "text/plain",
        "data_base64": base64.b64encode(
            b"Introduction\n\nThis is the body text.\n\nConclusion"
        ).decode("ascii"),
    }

    with patch("services.tutor_service.call_ai", return_value=mock_result) as mock_call:
        response = client.post(
            "/api/tutor/chat",
            json={
                "course_id": course_id,
                "message": "",
                "style": "helpful",
                "history": [],
                "attachment": attachment_payload,
            },
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["answer"] == mock_result.answer
    assert payload["used_course_context"] is False
    assert payload["sources"] == []
    assert payload["suggested_prompts"] == mock_result.suggested_prompts
    assert payload["session_id"] is not None
    assert mock_call.call_count == 1

    messages = db_session.exec(
        select(TutorChatMessage).where(TutorChatMessage.session_id == payload["session_id"])
    ).all()
    assert len(messages) == 2
    assert messages[0].content == "Please analyze the attached file and help me understand it."
