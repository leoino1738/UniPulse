from docx import Document
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph


def extract_docx_content(file_path):
    doc = Document(file_path)

    sections = []
    current_section = None

    for block in _iter_body_items(doc):
        if isinstance(block, Paragraph):
            style_name = block.style.name if block.style else "Normal"
            raw_text = block.text.strip()

            if not raw_text:
                continue

            if style_name == "Heading 1":
                if current_section is not None:
                    sections.append(current_section)
                current_section = {"heading": raw_text, "body": []}
                continue

            if current_section is None:
                current_section = {"heading": "", "body": []}

            line = _format_paragraph(block, style_name, raw_text)
            current_section["body"].append(line)

        elif isinstance(block, Table):
            if current_section is None:
                current_section = {"heading": "", "body": []}
            table_text = _format_table(block)
            if table_text:
                current_section["body"].append(table_text)

    if current_section is not None:
        sections.append(current_section)

    output = []
    for i, section in enumerate(sections):
        output.append({
            "section": i + 1,
            "heading": section["heading"],
            "body": "\n".join(section["body"]),
        })

    return output


def _iter_body_items(doc):
    """Yield Paragraph and Table objects in document order."""
    for child in doc.element.body:
        if child.tag == qn("w:p"):
            yield Paragraph(child, doc)
        elif child.tag == qn("w:tbl"):
            yield Table(child, doc)


def _format_paragraph(para, style_name, raw_text):
    if style_name.startswith("Heading"):
        level = _heading_level(style_name)
        return f"{'#' * level} {raw_text}"

    if "List Bullet" in style_name:
        return f"• {_format_runs(para) or raw_text}"

    if "List Number" in style_name:
        return f"- {_format_runs(para) or raw_text}"

    return _format_runs(para) or raw_text


def _format_runs(para):
    parts = []
    for run in para.runs:
        text = run.text
        if not text:
            continue
        if run.bold and run.italic:
            text = f"***{text}***"
        elif run.bold:
            text = f"**{text}**"
        elif run.italic:
            text = f"_{text}_"
        parts.append(text)
    return "".join(parts).strip()


def _heading_level(style_name):
    parts = style_name.split()
    if len(parts) == 2 and parts[1].isdigit():
        return int(parts[1])
    return 1


def _format_table(table):
    try:
        rows = []
        for row in table.rows:
            cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
            rows.append("| " + " | ".join(cells) + " |")

        if len(rows) > 1:
            separator = "| " + " | ".join(["---"] * len(table.columns)) + " |"
            rows.insert(1, separator)

        return "[Table]\n" + "\n".join(rows) if rows else ""
    except Exception:
        return ""
