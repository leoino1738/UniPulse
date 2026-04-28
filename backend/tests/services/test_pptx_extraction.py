import pytest
from unittest.mock import MagicMock, patch, PropertyMock
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.chart.data import ChartData
from pptx.enum.chart import XL_CHART_TYPE

from app.services.pptx_extraction import extract_pptx_content

def make_pptx(path: str, slides_spec: list[dict]) -> str:
    prs = Presentation()
    for spec in slides_spec:
        layout = prs.slide_layouts[1] if spec.get("title") else prs.slide_layouts[6]
        slide = prs.slides.add_slide(layout)
        if spec.get("title") and slide.shapes.title:
            slide.shapes.title.text = spec["title"]
        for text in spec.get("bodies", []):
            slide.shapes.add_textbox(Inches(1), Inches(2), Inches(6), Inches(1)).text_frame.text = text
        if spec.get("chart"):
            data = ChartData()
            data.categories = ["A", "B"]
            data.add_series("S", (1, 2))
            slide.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED, Inches(2), Inches(2), Inches(4), Inches(3), data)
    prs.save(path)
    return path
 

@pytest.fixture(scope="session")
def fx(tmp_path_factory):
    d = tmp_path_factory.mktemp("fixtures")
    return {
        "empty":      make_pptx(str(d / "empty.pptx"),      []),
        "simple":     make_pptx(str(d / "simple.pptx"),     [{"title": "My Title", "bodies": ["My Body"]}]),
        "multi":      make_pptx(str(d / "multi.pptx"),      [{"title": "A"}, {"title": "B"}, {"title": "C"}]),
        "no_title":   make_pptx(str(d / "no_title.pptx"),   [{"title": None, "bodies": ["text"]}]),
        "chart":      make_pptx(str(d / "chart.pptx"),      [{"title": "T", "chart": True}]),
    }

def emptypresentation(fx):
    assert extract_pptx_content(fx["empty"]) == []

def test(fx):
    result = extract_pptx_content(fx["simple"])
    assert result[0]["title"] == "My Title"
    assert "My Body" in result[0]["body"]

def testchartexists(fx):
    assert "(Has Embedded Chart)" in extract_pptx_content(fx["chart"])[0]["body"]
 
def testchartdoesnotexist(fx):
    assert "(Has Embedded Chart)" not in extract_pptx_content(fx["simple"])[0]["body"]

def filedoesnotexist(tmp_path):
    bad = tmp_path / "bad.pptx"
    bad.write_bytes(b"not a pptx")
    with pytest.raises(Exception):
        extract_pptx_content(str(bad))

def multipleelides(fx):
    result = extract_pptx_content(fx["multi"])
    assert [r["slide"] for r in result] == [1, 2, 3]

def emptystringtitle(fx):
    assert extract_pptx_content(fx["no_title"])[0]["title"] == ""