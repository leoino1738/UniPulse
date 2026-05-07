from models.content import MaterialType
from services.content_pipeline.chunker import ChunkData, chunk_text

# ── Slides ────────────────────────────────────────────────────────────────────

def test_slides_no_markers_returns_single_fallback_chunk():
    text = "Some content with no slide markers at all."
    chunks = chunk_text(text, MaterialType.SLIDES)
    assert len(chunks) == 1
    assert chunks[0].title == "Slides"

def test_slides_title_is_first_non_blank_line():
    text = "[Slide 1]\nBinary Search Trees\nEach node has at most 2 children.\n\n[Slide 2]\nGraphs\nA graph is a set of vertices."
    chunks = chunk_text(text, MaterialType.SLIDES)
    assert chunks[0].title == "Binary Search Trees"
    assert chunks[1].title == "Graphs"

def test_slides_source_slide_numbers_correct():
    text = "[Slide 1]\nIntro\nBody.\n\n[Slide 2]\nMiddle\nBody.\n\n[Slide 3]\nEnd\nBody."
    chunks = chunk_text(text, MaterialType.SLIDES)
    assert chunks[0].source_slide_numbers == [1]
    assert chunks[1].source_slide_numbers == [2]
    assert chunks[2].source_slide_numbers == [3]

def test_chunks_are_chunk_data_instances():
    text = "[Slide 1]\nTitle\nContent."
    chunks = chunk_text(text, MaterialType.SLIDES)
    assert all(isinstance(c, ChunkData) for c in chunks)

# ── PDF ───────────────────────────────────────────────────────────────────────

def test_pdf_no_markers_returns_single_chunk():
    text = "A plain paragraph of PDF text with no page markers."
    chunks = chunk_text(text, MaterialType.PDF)
    assert len(chunks) == 1
    assert text.strip() in chunks[0].content

# ── Lecture recording fallback ────────────────────────────────────────────────

def test_lecture_recording_returns_single_chunk():
    text = "This is a transcript of the lecture. It covers many topics."
    chunks = chunk_text(text, MaterialType.LECTURE_RECORDING)
    assert len(chunks) == 1
    assert chunks[0].content == text.strip()

# ── Edge cases ────────────────────────────────────────────────────────────────

def test_whitespace_only_returns_empty():
    assert chunk_text("   \n\t  ", MaterialType.SLIDES) == []

def test_chunk_data_has_required_fields():
    text = "[Slide 1]\nTitle\nContent here."
    chunks = chunk_text(text, MaterialType.SLIDES)
    c = chunks[0]
    assert hasattr(c, "title")
    assert hasattr(c, "content")
    assert hasattr(c, "source_slide_numbers")
    assert isinstance(c.source_slide_numbers, list)
