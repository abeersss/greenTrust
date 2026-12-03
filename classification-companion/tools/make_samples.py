"""Regenerate the fictional .docx sample documents (standard library only).

The generated files are committed, so you only need this if you edit the text below:
    python tools/make_samples.py
"""
import os
import zipfile
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "sample_data", "documents")

CONTENT_TYPES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>"""

RELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>"""


def make_docx(path, paragraphs, rtl=False):
    bidi = "<w:pPr><w:bidi/></w:pPr>" if rtl else ""
    rtl_run = "<w:rPr><w:rtl/></w:rPr>" if rtl else ""
    body = "".join(
        f"<w:p>{bidi}<w:r>{rtl_run}<w:t xml:space=\"preserve\">{escape(p)}</w:t></w:r></w:p>" for p in paragraphs
    )
    doc = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        f"<w:body>{body}</w:body></w:document>"
    )
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        # Fixed timestamps keep the files byte-identical across regenerations.
        for name, data in (("[Content_Types].xml", CONTENT_TYPES), ("_rels/.rels", RELS), ("word/document.xml", doc)):
            info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, data)


def main():
    make_docx(
        os.path.join(DOCS, "payroll_march_2026.docx"),
        [
            "Payroll summary — March 2026 (FICTIONAL)",
            "Prepared by the fictional HR Operations team for the finance controller.",
            "Employee E-1001: basic salary 18,000; housing 4,500; IBAN SA00 0000 0000 0000 0000 1001.",
            "Employee E-1002: basic salary 15,200; housing 3,800; IBAN SA00 0000 0000 0000 0000 1002.",
            "Payroll run approved for transfer on 27 March 2026.",
        ],
    )
    make_docx(
        os.path.join(DOCS, "بيانات_الموظفين.docx"),
        [
            "بيانات الموظفين الجدد — قسم الموارد البشرية (وثيقة وهمية)",
            "الموظف الأول: رقم الهوية الوطنية 1000000001، تاريخ الميلاد 1990/01/01.",
            "الموظف الثاني: رقم الهوية الوطنية 1000000002، تاريخ الميلاد 1992/05/12.",
            "جميع البيانات الواردة في هذه الوثيقة وهمية لأغراض العرض فقط.",
        ],
        rtl=True,
    )
    make_docx(
        os.path.join(DOCS, "legacy_finance_note.docx"),
        [
            "Finance note — legacy archive (FICTIONAL)",
            "Quarterly accrual adjustments for the fictional Eastern region; bank account reconciliation attached.",
        ],
    )
    print("Generated .docx samples in", DOCS)


if __name__ == "__main__":
    main()
