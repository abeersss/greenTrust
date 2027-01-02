"""Regenerate sample_data/mock_sharepoint/library_manifest.json (fictional).

Shapes follow Microsoft Graph v1.0 as documented on Microsoft Learn (checked 2026-12-03):
driveItem (id, name, eTag, cTag, parentReference) and the extractSensitivityLabels action result
{"value": {"labels": [{sensitivityLabelId, assignmentMethod, tenantId}]}}, plus its documented
423 error codes. These are SIMULATED responses; real tenant behaviour is checked separately.
    python tools/make_manifest.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TENANT = "00000000-0000-4000-8000-00000000c0de"
OTHER_TENANT = "00000000-0000-4000-8000-0000000f0e19"
L = {
    "public": "a1000000-0000-4000-8000-000000000001",
    "general": "a1000000-0000-4000-8000-000000000002",
    "confidential": "a1000000-0000-4000-8000-000000000003",
    "board_only": "a1000000-0000-4000-8000-000000000004",
    "legacy_finance": "a1000000-0000-4000-8000-000000000005",
}


def ok(label=None, method="standard", tenant=TENANT):
    labels = [{"sensitivityLabelId": label, "assignmentMethod": method, "tenantId": tenant}] if label else []
    return {"status": 200, "body": {"value": {"@odata.type": "microsoft.graph.extractSensitivityLabelsResult", "labels": labels}}}


def err(status, code, msg):
    return {"status": status, "body": {"error": {"code": code, "message": msg}}}


def item(n, name, versions, **extra):
    vs = []
    for i, v in enumerate(versions):
        v = dict(v) if isinstance(v, dict) else {"file": v}
        content_rev = v.pop("content_rev", i + 1)
        vs.append({"eTag": f"\"{{MOCK-{n:04d}}},{i + 1}\"", "cTag": f"\"c:{{MOCK-{n:04d}}},{content_rev}\"",
                   "lastModifiedDateTime": f"2026-11-{10 + i:02d}T09:00:00Z", **v})
    return {"id": f"01MOCKITEM{n:04d}", "name": name,
            "parentReference": {"driveId": "b!MOCK-DRIVE-0001", "path": "/drive/root:/Shared Documents"},
            "versions": vs, **extra}


items = [
    item(1, "payroll_march_2026.docx", ["payroll_march_2026.docx"], extractSensitivityLabels=ok()),
    item(2, "board_minutes_q3_2026.md", ["board_minutes_q3_2026.md"], extractSensitivityLabels=ok(L["confidential"])),
    item(3, "staff_newsletter_nov_2026.md", ["staff_newsletter_nov_2026.md"], extractSensitivityLabels=ok()),
    # version 2 = label changed to General by a user, content unchanged (eTag changes, cTag does not)
    item(4, "press_release_product_launch.txt", [
        {"file": "press_release_product_launch.txt", "extractSensitivityLabels": ok(L["public"])},
        {"file": "press_release_product_launch.txt", "content_rev": 1, "extractSensitivityLabels": ok(L["general"], "privileged")}]),
    item(5, "project_budget_2027.md", ["project_budget_2027.md"], extractSensitivityLabels=ok()),
    item(6, "vendor_contract_draft.txt", ["vendor_contract_draft.txt"], extractSensitivityLabels=ok(L["public"])),
    item(7, "meeting_notes_misc.txt", ["meeting_notes_misc.txt"], extractSensitivityLabels=ok()),
    item(8, "scanned_agreement.pdf", ["scanned_agreement.pdf"], labelSupport="unsupported"),
    item(9, "customer_list.txt", ["customer_list_v1.txt", "customer_list_v2.txt"], extractSensitivityLabels=ok()),
    item(10, "محضر_اجتماع_مجلس_الإدارة.txt", ["محضر_اجتماع_مجلس_الإدارة.txt"], extractSensitivityLabels=ok()),
    item(11, "بيانات_الموظفين.docx", ["بيانات_الموظفين.docx"], extractSensitivityLabels=ok()),
    item(12, "تعميم_سياسة_الإجازات.txt", ["تعميم_سياسة_الإجازات.txt"], extractSensitivityLabels=ok(L["public"])),
    item(13, "بيان_صحفي_افتتاح_الفرع.md", ["بيان_صحفي_افتتاح_الفرع.md"], extractSensitivityLabels=ok()),
    # label with encryption: label extractable, content stays encrypted for the app
    item(14, "q4_forecast_protected.docx", ["q4_forecast_protected.docx"], extractSensitivityLabels=ok(L["confidential"]), protection="encrypted"),
    # Double Key Encryption: SharePoint cannot open the file -> documented 423 fileDoubleKeyEncrypted
    item(15, "merger_model_dke.xlsx", ["merger_model_dke.xlsx"],
         extractSensitivityLabels=err(423, "fileDoubleKeyEncrypted", "File is protected via double key encryption."), protection="dke"),
    # label GUID not in the customer-approved mapping
    item(16, "legacy_finance_note.docx", ["legacy_finance_note.docx"], extractSensitivityLabels=ok(L["legacy_finance"])),
    # unique permissions exclude the app: listing shows it, reads are refused
    item(17, "hr_case_restricted.docx", ["hr_case_restricted.docx"], contentAccess=403,
         extractSensitivityLabels=err(403, "accessDenied", "Access denied")),
    # label applied by a different tenant only (e.g. received from a partner)
    item(18, "partner_brief_external.docx", ["legacy_finance_note.docx"], extractSensitivityLabels=ok("b2000000-0000-4000-8000-0000000000aa", tenant=OTHER_TENANT)),
]
manifest = {
    "_comment": "FICTIONAL mock of one SharePoint document library. Responses are SIMULATED in the documented Microsoft Graph v1.0 shapes. 'versions' lets the demo simulate edits and label changes without touching any source file.",
    "tenantId": TENANT,
    "site": {"id": "mock.sharepoint.example,0000,0001", "displayName": "Northwind Corporate (FICTIONAL)"},
    "drive": {"id": "b!MOCK-DRIVE-0001", "name": "Corporate Documents"},
    "tenantLabels": [
        {"id": L["public"], "name": "Public"}, {"id": L["general"], "name": "General"},
        {"id": L["confidential"], "name": "Confidential", "hasProtection": True}, {"id": L["board_only"], "name": "Board Only", "hasProtection": True},
        {"id": L["legacy_finance"], "name": "Legacy Finance (retired)"},
    ],
    "customerLabelMapping": {"_comment": "Seed of the customer-approved mapping table (label GUID -> org level). Legacy Finance is intentionally absent.",
                             L["public"]: "public", L["general"]: "internal", L["confidential"]: "confidential", L["board_only"]: "board_restricted"},
    "items": items,
}
with open(os.path.join(ROOT, "sample_data", "mock_sharepoint", "library_manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
print(len(items), "items")
