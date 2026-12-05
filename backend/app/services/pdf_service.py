
from pypdf import PdfReader
from io import BytesIO


def extract_text_from_pdf(file_content: bytes) -> str:
    """Extract text from an uploaded PDF file."""

    pdf_file = BytesIO(file_content)
    reader = PdfReader(pdf_file)

    extracted_text = ""

    for page in reader.pages:
        page_text = page.extract_text()

        if page_text:
            extracted_text += page_text + "\n"

    if not extracted_text.strip():
        raise ValueError(
            "No readable text found. Please upload a text-based PDF."
        )

    return extracted_text.strip()
