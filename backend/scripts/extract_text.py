"""Prints the text of each page of a PDF as a JSON array (PyMuPDF)."""
import json
import sys

import pymupdf

with pymupdf.open(sys.argv[1]) as document:
    pages = [page.get_text("text", sort=True).strip() for page in document]
sys.stdout.buffer.write(json.dumps(pages, ensure_ascii=False).encode("utf-8"))
