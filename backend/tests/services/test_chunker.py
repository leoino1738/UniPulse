from models.content import MaterialType
from services.content_pipeline.chunker import chunk_text


def test_empty_text_returns_no_chunks():
    assert chunk_text("", MaterialType.PDF) == []
    assert chunk_text("   \n  ", MaterialType.SLIDES) == []


def test_slides_split_on_slide_markers():
    text = (
        "[Slide 1]\nIntroduction\nWelcome to the course\n\n"
        "[Slide 2]\nAgenda\nPoint A\nPoint B\n\n"
        "[Slide 3]\nConclusion\nThanks"
    )
    chunks = chunk_text(text, MaterialType.SLIDES)

    assert len(chunks) == 3
    assert chunks[0].title == "Introduction"
    assert chunks[0].source_slide_numbers == [1]
    assert "Welcome to the course" in chunks[0].content
    assert chunks[1].title == "Agenda"
    assert chunks[1].source_slide_numbers == [2]
    assert chunks[2].source_slide_numbers == [3]


def test_slides_skip_empty_slide_bodies():
    text = "[Slide 1]\nOnly slide\n\n[Slide 2]\n\n[Slide 3]\nLast"
    chunks = chunk_text(text, MaterialType.SLIDES)

    assert len(chunks) == 2
    assert chunks[0].source_slide_numbers == [1]
    assert chunks[1].source_slide_numbers == [3]


def test_slides_title_skips_notes_marker():
    text = "[Slide 1]\n[Notes]: speaker notes go here\nActual Title\nBody text"
    chunks = chunk_text(text, MaterialType.SLIDES)

    assert chunks[0].title == "Actual Title"


def test_pdf_with_numbered_headings():
    text = (
        "[Page 1]\n1. Introduction\nThis course covers data structures.\n"
        "More intro text.\n\n"
        "[Page 2]\n2. Arrays\nArrays are contiguous memory.\n\n"
        "[Page 3]\n3. Linked Lists\nLinked lists use nodes."
    )
    chunks = chunk_text(text, MaterialType.PDF)

    assert len(chunks) == 3
    assert chunks[0].title.startswith("1.")
    assert "data structures" in chunks[0].content
    assert 1 in chunks[0].source_slide_numbers
    assert chunks[1].title.startswith("2.")
    assert chunks[2].title.startswith("3.")


def test_pdf_falls_back_to_page_chunks_without_headings():
    text = (
        "[Page 1]\nJust some body text without any headings at all.\n\n"
        "[Page 2]\nMore body text, also no headings here either."
    )
    chunks = chunk_text(text, MaterialType.PDF)

    assert len(chunks) == 2
    assert chunks[0].source_slide_numbers == [1]
    assert chunks[1].source_slide_numbers == [2]


def test_pdf_allcaps_headings_detected():
    text = (
        "[Page 1]\nINTRODUCTION\nBody paragraph one.\n\n"
        "[Page 2]\nMETHODOLOGY\nBody paragraph two.\n\n"
        "[Page 3]\nRESULTS\nBody paragraph three."
    )
    chunks = chunk_text(text, MaterialType.PDF)

    assert len(chunks) == 3
    assert chunks[0].title == "INTRODUCTION"
    assert chunks[1].title == "METHODOLOGY"
    assert chunks[2].title == "RESULTS"


def test_pdf_chunk_spanning_pages_tracks_both():
    text = (
        "[Page 1]\n1. Overview\nStarts on page one\n\n"
        "[Page 2]\nContinues on page two\n\n"
        "[Page 3]\n2. Next Section\nNew section here"
    )
    chunks = chunk_text(text, MaterialType.PDF)

    assert len(chunks) == 2
    assert chunks[0].source_slide_numbers == [1, 2]
    assert chunks[1].source_slide_numbers == [3]
