"""Local text extraction. Read-only: files are opened with mode 'rb' and never written.

Supported: .txt, .md, .csv, .docx (via zipfile/XML). Anything else, or anything that fails to
parse, raises Unreadable so the caller routes the file to human review instead of guessing.
"""
import io
import re
import zipfile
from xml.etree import ElementTree

TEXT_EXT = {".txt", ".md", ".csv"}
DOCX_EXT = {".docx"}
W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
MAX_BYTES = 20 * 1024 * 1024


class Unreadable(Exception):
    """Raised when text cannot be extracted. `code` is a stable reason code for UI/audit."""

    def __init__(self, code, detail=""):
        super().__init__(f"{code}: {detail}")
        self.code = code
        self.detail = detail


def extract_text(name: str, data: bytes) -> str:
    ext = ("." + name.rsplit(".", 1)[-1].lower()) if "." in name else ""
    if len(data) > MAX_BYTES:
        raise Unreadable("too_large", f"{len(data)} bytes")
    if ext in TEXT_EXT:
        try:
            text = data.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise Unreadable("bad_encoding", "not valid UTF-8")
        if "\x00" in text:
            raise Unreadable("binary_content", "text file contains binary data")
        return text
    if ext in DOCX_EXT:
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                xml = z.read("word/document.xml")
            root = ElementTree.fromstring(xml)
        except (zipfile.BadZipFile, KeyError, ElementTree.ParseError) as e:
            raise Unreadable("corrupt_or_protected", type(e).__name__)
        paras = []
        for p in root.iter(W_NS + "p"):
            paras.append("".join(t.text or "" for t in p.iter(W_NS + "t")))
        text = "\n".join(paras)
        if not text.strip():
            raise Unreadable("empty_document", "no text runs")
        return text
    if ext == ".pdf":
        raise Unreadable("unsupported_format", "PDF extraction/OCR not enabled in the simulation")
    if ext in {".png", ".jpg", ".jpeg", ".gif", ".bmp", ".tif", ".tiff"}:
        raise Unreadable("unsupported_format", "image; OCR not enabled")
    raise Unreadable("unsupported_format", ext or "no extension")


def sniff_language(text: str) -> str:
    ar = len(re.findall("[؀-ۿ]", text))
    lat = len(re.findall("[A-Za-z]", text))
    if ar and lat:
        return "ar" if ar > lat else "en"
    return "ar" if ar else "en"
