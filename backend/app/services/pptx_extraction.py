from typing import Any, List, Dict

from pptx import Presentation

prs = Presentation('test1.pptx')

from pptx import Presentation

for slide in prs.slides:
    for shape in slide.shapes:
        if hasattr(shape, "text"):
            print(shape.text)
