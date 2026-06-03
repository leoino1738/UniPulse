"""Tests for vision-based image text extraction (WS4, M3-R1)."""

from unittest.mock import MagicMock, patch

from services.content_pipeline.image_parser import extract_image_text


def _mock_openai_returning(text: str):
    """Build a mock OpenAI client whose vision call returns ``text``."""
    message = MagicMock()
    message.content = text
    choice = MagicMock()
    choice.message = message
    response = MagicMock()
    response.choices = [choice]

    client = MagicMock()
    client.chat.completions.create.return_value = response
    return client


@patch("services.content_pipeline.image_parser.OpenAI")
@patch(
    "services.storage_service.StorageService.download_file",
    return_value=b"\x89PNG fake bytes",
)
def test_extract_image_text_uses_vision(mock_download, mock_openai):
    mock_openai.return_value = _mock_openai_returning(
        "Slide title\nKey point about gradients"
    )

    text = extract_image_text("https://spaces.example.com/bucket/materials/1/note.png")

    assert "gradients" in text
    mock_download.assert_called_once()

    # The vision request must include an image_url part and use a vision model.
    _, kwargs = mock_openai.return_value.chat.completions.create.call_args
    content_parts = kwargs["messages"][0]["content"]
    assert any(p.get("type") == "image_url" for p in content_parts)
    assert kwargs["model"] == "gpt-4o"
    data_url = next(p for p in content_parts if p["type"] == "image_url")["image_url"][
        "url"
    ]
    assert data_url.startswith("data:image/png;base64,")


@patch("services.content_pipeline.image_parser.OpenAI")
@patch(
    "services.storage_service.StorageService.download_file", return_value=b"jpeg-bytes"
)
def test_extract_image_text_handles_empty_response(mock_download, mock_openai):
    mock_openai.return_value = _mock_openai_returning(None)
    text = extract_image_text("https://spaces.example.com/bucket/x/scan.jpg")
    assert text == ""
