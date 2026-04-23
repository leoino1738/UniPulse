from pptx import Presentation


def extract_pptx_content(file_path):
    prs = Presentation(file_path)

    count = 0
    slidesoutput = []

    for slide in prs.slides:
        count += 1
        title = ""

        if slide.shapes.title:
            title = slide.shapes.title.text.strip()

        body = []

        for shape in slide.shapes:
            if shape.has_text_frame:
                text = shape.text.strip()
                if text:
                    body.append(text)

            if shape.has_chart:
                body.append("(Has Embedded Chart)")

        bodytext = "\n".join(body)

        slide_data = {
            "slide": count,
            "title": title,
            "body": bodytext,
        }

        slidesoutput.append(slide_data)

    return slidesoutput