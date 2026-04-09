from typing import Any, List, Dict

from pptx import Presentation

prs = Presentation('test1.pptx')

from pptx import Presentation
count =0

slidesoutput = []

for slide in prs.slides:
    count += 1
    title = ""
    if slide.shapes.title:
        title = slide.shapes.title.text

    body = []

    for shape in slide.shapes:
        if shape.has_text_frame:
            text = shape.text.strip()
            if text:
                body.append(text)

        if shape.has_chart:
            body.append("(Has Embeded Chart)")

    bodytext = "\n".join(body)


    slide_data = {
        "slide": count,
        "title": title,
        "body": bodytext,
    }

    slidesoutput.append(slide_data)

for s in slidesoutput:
    print(s)