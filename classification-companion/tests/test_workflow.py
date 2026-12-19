import csv
import io
import json
import os
import re
import sqlite3
import unittest

from gtcc import seed
from gtcc.export import export_audit
from gtcc.service import Forbidden, Invalid
from tests.helpers import BASE, fresh, scanned, tree_hashes

EXPECTED = {  # file -> (existing label, proposed level, flags)
    "payroll_march_2026.docx": (None, "confidential", []),
    "board_minutes_q3_2026.md": ("confidential", "board_restricted", ["existing_label_conflict"]),
    "staff_newsletter_nov_2026.md": (None, "internal", []),
    "press_release_product_launch.txt": ("public", "public", []),
    "project_budget_2027.md": (None, "confidential", ["conflict"]),
    "vendor_contract_draft.txt": ("public", "confidential", ["existing_label_conflict"]),
    "meeting_notes_misc.txt": (None, "internal", ["ambiguous"]),
    "scanned_agreement.pdf": (None, None, ["unreadable"]),
    "customer_list.txt": (None, "confidential", []),
    "محضر_اجتماع_مجلس_الإدارة.txt": (None, "board_restricted", []),
    "بيانات_الموظفين.docx": (None, "confidential", []),
    "تعميم_سياسة_الإجازات.txt": ("public", "internal", ["existing_label_conflict"]),
    "بيان_صحفي_افتتاح_الفرع.md": (None, "public", []),
    "q4_forecast_protected.docx": ("confidential", None, ["unreadable"]),
    "merger_model_dke.xlsx": (None, None, ["unreadable", "label_unavailable"]),
    "legacy_finance_note.docx": (None, "confidential", ["label_unmapped"]),
    "hr_case_restricted.docx": (None, None, ["access_denied"]),
    "partner_brief_external.docx": (None, "confidential", ["label_unavailable"]),
}


class TestScan(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s, cls.p = scanned()

    def test_scope_preview_lists_files_before_scan(self):
        s = fresh()
        prev = s.preview_scope("mock-sp")
        self.assertEqual(len(prev["items"]), 18)
        self.assertEqual(s.db.execute("SELECT COUNT(*) FROM proposal").fetchone()[0], 0)

    def test_scan_requires_approved_policy(self):
        s = fresh(approved=False)
        with self.assertRaises(Invalid):
            s.scan(s.person("u-champion"), "mock-sp")

    def test_expected_proposals_both_languages(self):
        self.assertEqual(set(self.p), set(EXPECTED))
        for name, (existing, level, flags) in EXPECTED.items():
            p = self.p[name]
            with self.subTest(name=name):
                self.assertEqual(p["asset_version"]["existing_label"], existing)
                self.assertEqual(p["proposed_level"], level)
                self.assertEqual(p["flags"], flags)
                self.assertEqual(p["status"], "pending")
        self.assertEqual(self.p["بيانات_الموظفين.docx"]["asset"]["language"], "ar")
        self.assertEqual(self.p["payroll_march_2026.docx"]["asset"]["language"], "en")

    def test_every_proposal_cites_exact_approved_clause(self):
        pol = self.s.current_policy()
        clause_text = {r["id"]: {x["text"] for x in r["sources"]} for r in pol["rules"]}
        for name, p in self.p.items():
            if p["proposed_level"] is None:
                continue
            with self.subTest(name=name):
                self.assertTrue(p["clauses"])
                for c in p["clauses"]:
                    self.assertEqual({x["text"] for x in c["sources"]}, clause_text[c["rule_id"]])
                    self.assertEqual(next(r for r in pol["rules"] if r["id"] == c["rule_id"])["level_id"], p["proposed_level"])
        self.assertEqual(self.p["بيانات_الموظفين.docx"]["rule_ids"], ["R3.2"])
        conflict = self.p["project_budget_2027.md"]["conflict_clauses"]
        self.assertEqual({c["rule_id"] for c in conflict}, {"R3.6", "R3.7"})

    def test_scan_never_applies_labels(self):
        self.assertEqual(self.s.db.execute("SELECT COUNT(*) FROM simulated_label_state").fetchone()[0], 0)
        self.assertEqual(self.s.db.execute("SELECT COUNT(*) FROM review_decision").fetchone()[0], 0)
        self.assertEqual(self.s.db.execute("SELECT COUNT(*) FROM application_event").fetchone()[0], 0)

    def test_unreadable_and_ambiguous_never_silently_low(self):
        self.assertIsNone(self.p["scanned_agreement.pdf"]["proposed_level"])
        self.assertEqual(self.p["scanned_agreement.pdf"]["unreadable_code"], "unsupported_format")
        q = self.s.queue({"flag": "ambiguous"})
        self.assertEqual([x["asset"]["name"] for x in q], ["meeting_notes_misc.txt"])

    def test_queue_filters(self):
        self.assertEqual({x["asset"]["name"] for x in self.s.queue({"label_conflict": "1"})},
                         {"board_minutes_q3_2026.md", "vendor_contract_draft.txt", "تعميم_سياسة_الإجازات.txt"})
        self.assertEqual(len(self.s.queue({"level": "board_restricted"})), 2)
        self.assertEqual(len(self.s.queue({"status": "pending"})), 18)

    def test_local_folder_collection(self):
        s = fresh()
        r = s.scan(s.person("u-champion"), "local-demo")
        by = {p["asset"]["name"]: p for p in s.results(r["scan_run_id"])["proposals"]}
        self.assertEqual(by["hr_onboarding_checklist.txt"]["proposed_level"], "internal")
        self.assertEqual(by["hr_onboarding_checklist.txt"]["flags"], [])
        self.assertEqual(by["قائمة_العملاء_جدة.txt"]["proposed_level"], "confidential")
        self.assertEqual(by["whiteboard_photo.png"]["flags"], ["unreadable"])
        # stewards are scoped per collection
        with self.assertRaises(Forbidden):
            s.decide(s.person("u-steward-sara"), by["hr_onboarding_checklist.txt"]["id"], "confirm")
        s.decide(s.person("u-steward-khalid"), by["hr_onboarding_checklist.txt"]["id"], "confirm")


class TestReviewAndApply(unittest.TestCase):
    def setUp(self):
        self.s, self.p = scanned()
        self.sara = self.s.person("u-steward-sara")

    def test_confirm_confidential_then_apply_separate_events(self):
        pid = self.p["payroll_march_2026.docx"]["id"]
        self.s.decide(self.sara, pid, "confirm")
        self.assertEqual(self.s.db.execute("SELECT COUNT(*) FROM simulated_label_state").fetchone()[0], 0)
        self.s.apply(self.sara, pid)
        types = [e["event_type"] for e in reversed(self.s.audit_events(self.sara, {"asset_id": self.p["payroll_march_2026.docx"]["asset"]["id"]}))]
        self.assertEqual(types, ["proposal_created", "review_confirm", "label_approved", "label_application_simulated"])
        state = self.s.simulated_labels()
        self.assertEqual([(x["name"], x["level_id"]) for x in state], [("payroll_march_2026.docx", "confidential")])

    def test_change_requires_reason(self):
        pid = self.p["staff_newsletter_nov_2026.md"]["id"]
        with self.assertRaises(Invalid):
            self.s.decide(self.sara, pid, "change", "public", "")
        p = self.s.decide(self.sara, pid, "change", "public", "Approved for publication by comms.")
        self.assertEqual(p["decisions"][-1]["final_level"], "public")
        self.assertEqual(p["status"], "approved")
        self.s.apply(self.sara, pid)
        ev = self.s.audit_events(self.sara, {"event_type": "review_change"})[0]
        self.assertEqual((ev["proposed_label"], ev["final_label"], ev["reason"]), ("internal", "public", "Approved for publication by comms."))

    def test_flagged_items_need_reason_and_unreadable_needs_choice(self):
        with self.assertRaises(Invalid):
            self.s.decide(self.sara, self.p["project_budget_2027.md"]["id"], "confirm")
        with self.assertRaises(Invalid):
            self.s.decide(self.sara, self.p["scanned_agreement.pdf"]["id"], "confirm", reason="x")
        self.s.decide(self.sara, self.p["scanned_agreement.pdf"]["id"], "change", "confidential", "Signed contract scan; treated as Confidential.")

    def test_escalation_flow(self):
        pid = self.p["meeting_notes_misc.txt"]["id"]
        with self.assertRaises(Invalid):
            self.s.decide(self.sara, pid, "escalate", reason="")
        self.s.decide(self.sara, pid, "escalate", reason="Owner to decide.")
        with self.assertRaises(Invalid) as cm:
            self.s.apply(self.sara, pid)
        self.assertIn("escalated_awaiting_owner", str(cm.exception))
        with self.assertRaises(Forbidden):  # steward cannot resolve an escalation
            self.s.decide(self.sara, pid, "confirm", reason="x")
        noura = self.s.person("u-owner-noura")
        self.s.decide(noura, pid, "change", "public", "Owner: nothing sensitive.")
        self.s.apply(noura, pid)

    def test_roles_without_review_rights_are_refused(self):
        pid = self.p["payroll_march_2026.docx"]["id"]
        for who in ("u-champion", "u-admin", "u-auditor", "u-owner-noura", "u-steward-khalid"):
            with self.subTest(who=who), self.assertRaises(Forbidden):
                self.s.decide(self.s.person(who), pid, "confirm")

    def test_pending_cannot_be_applied(self):
        with self.assertRaises(Invalid) as cm:
            self.s.apply(self.sara, self.p["vendor_contract_draft.txt"]["id"])
        self.assertIn("pending_review", str(cm.exception))

    def test_unauthorized_actor_cannot_apply(self):
        pid = self.p["payroll_march_2026.docx"]["id"]
        self.s.decide(self.sara, pid, "confirm")
        for who in ("u-champion", "u-auditor", "u-admin", "u-steward-khalid"):
            with self.subTest(who=who), self.assertRaises(Forbidden):
                self.s.apply(self.s.person(who), pid)
        self.assertEqual(self.s.simulated_labels(), [])

    def test_decision_by_revoked_reviewer_cannot_be_applied(self):
        pid = self.p["payroll_march_2026.docx"]["id"]
        self.s.decide(self.sara, pid, "confirm")
        self.s.set_person_active(self.s.person("u-admin"), "u-steward-sara", False)
        noura = self.s.person("u-owner-noura")  # an authorized person attempts application
        with self.assertRaises(Invalid) as cm:
            self.s.apply(noura, pid)
        self.assertIn("decision_by_unauthorized_reviewer", str(cm.exception))
        self.assertEqual(self.s.simulated_labels(), [])

    def test_content_change_after_approval_makes_decision_stale(self):
        cust = self.p["customer_list.txt"]
        self.s.decide(self.sara, cust["id"], "confirm")
        self.s.simulate_external_edit(self.s.person("u-admin"), "mock-sp", cust["asset"]["external_id"])
        with self.assertRaises(Invalid) as cm:
            self.s.apply(self.sara, cust["id"])
        self.assertIn("stale", str(cm.exception))
        stale = self.s.audit_events(self.sara, {"event_type": "decision_marked_stale"})[0]
        self.assertEqual(stale["details"]["reasons"], ["content_changed"])
        with self.assertRaises(Invalid):
            self.s.decide(self.sara, cust["id"], "confirm")
        # fresh scan -> fresh proposal for the new version -> fresh review -> can apply
        r = self.s.scan(self.s.person("u-champion"), "mock-sp")
        new = next(p for p in self.s.results(r["scan_run_id"])["proposals"] if p["asset"]["name"] == "customer_list.txt")
        self.assertNotEqual(new["asset_version"]["content_hash"], cust["asset_version"]["content_hash"])
        self.s.decide(self.sara, new["id"], "confirm")
        self.s.apply(self.sara, new["id"])

    def test_policy_version_change_makes_decision_stale(self):
        pid = self.p["payroll_march_2026.docx"]["id"]
        self.s.decide(self.sara, pid, "confirm")
        admin = self.s.person("u-admin")
        self.s.draft_from_current(admin)
        self.s.update_rule(admin, "R3.1", {"keywords": ["salary", "payroll", "IBAN", "bank account", "payslip"]})
        self.s.approve_draft(admin)
        with self.assertRaises(Invalid) as cm:
            self.s.apply(self.sara, pid)
        self.assertIn("stale", str(cm.exception))

    def test_existing_label_change_makes_decision_stale(self):
        p = self.p["press_release_product_launch.txt"]
        self.s.decide(self.sara, p["id"], "confirm")
        con = self.s.connector("mock-sp")
        # simulate someone relabelling the item in the (mock) service
        self.s.connector = lambda cid, _c=con: _c
        con.items[p["asset"]["external_id"]]["versions"][0]["extractSensitivityLabels"]["body"]["value"]["labels"][0]["sensitivityLabelId"] = \
            "a1000000-0000-4000-8000-000000000002"
        with self.assertRaises(Invalid) as cm:
            self.s.apply(self.sara, p["id"])
        self.assertIn("existing_label_changed", str(cm.exception))


class TestIsolationAndAudit(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.before = tree_hashes(os.path.join(BASE, "sample_data"))
        cls.s = fresh(approved=False)
        cls.ids = seed.run_demo(cls.s, out=lambda *_: None)
        cls.s.scan(cls.s.person("u-champion"), "local-demo")

    def test_source_files_untouched(self):
        self.assertEqual(tree_hashes(os.path.join(BASE, "sample_data")), self.before)

    def test_simulation_changes_only_its_own_state(self):
        apps = self.s.db.execute("SELECT outcome FROM application_event").fetchall()
        self.assertTrue(any(a[0] == "simulated_applied" for a in apps))
        ev = self.s.audit_events(self.s.person("u-auditor"), {"event_type": "label_application_simulated"})
        self.assertTrue(ev and all(e["details"]["source_modified"] is False and e["details"]["connector_write"] is False for e in ev))
        from gtcc.connectors import ReadOnlyViolation
        with self.assertRaises(ReadOnlyViolation):
            self.s.connector("mock-sp").apply_label("x", "confidential")

    def test_audit_record_fields(self):
        auditor = self.s.person("u-auditor")
        e = self.s.audit_events(auditor, {"event_type": "review_change"})[0]
        for k in ("asset_id", "asset_version", "content_hash", "policy_version", "proposed_label", "actor_id", "reviewer_action", "reason", "final_label", "ts"):
            self.assertTrue(e[k], k)
        a = self.s.audit_events(auditor, {"event_type": "label_application_simulated"})[0]
        self.assertEqual(a["outcome"], "simulated_success")

    def test_no_raw_content_or_policy_text_in_audit_or_exports(self):
        auditor = self.s.person("u-auditor")
        blobs = [json.dumps(export_audit(self.s, auditor, "json"), ensure_ascii=False), export_audit(self.s, auditor, "csv")["content"]]
        with sqlite3.connect(self.s.db_path) as c:
            blobs.append(json.dumps(c.execute("SELECT * FROM audit_event").fetchall(), ensure_ascii=False))
        secrets = []
        from gtcc.extract import extract_text, Unreadable
        for folder in ("documents", "local_folder_demo"):
            d = os.path.join(BASE, "sample_data", folder)
            for f in os.listdir(d):
                try:
                    with open(os.path.join(d, f), "rb") as fh:
                        text = extract_text(f, fh.read())
                except Unreadable:
                    continue
                secrets += [ln.strip() for ln in text.splitlines() if len(ln.strip()) > 20]
                secrets += re.findall(r"SA00[ \d]+|\b1000000\d{3}\b", text)  # IBANs / national IDs
        for lang in ("en", "ar"):
            secrets += [ln.split(" ", 1)[1] for ln in seed.read_sample_policy(lang).splitlines() if re.match(r"^\d+\.\d+ ", ln)]
        self.assertGreater(len(secrets), 60)
        for blob in blobs:
            for sec in secrets:
                self.assertNotIn(sec, blob)
        rows = list(csv.DictReader(io.StringIO(blobs[1])))
        self.assertTrue(rows and "hash" in rows[0])

    def test_hash_chain_and_append_only(self):
        self.assertTrue(self.s.verify_audit_chain()["ok"])
        with self.assertRaises(sqlite3.DatabaseError):
            self.s.db.execute("UPDATE audit_event SET reason='tampered' WHERE id=1")
        with self.assertRaises(sqlite3.DatabaseError):
            self.s.db.execute("DELETE FROM audit_event")

    def test_demo_outcomes(self):
        st = {r[0]: r[1] for r in self.s.db.execute("SELECT id,status FROM proposal")}
        self.assertEqual(st[self.ids["payroll"]], "applied")
        self.assertEqual(st[self.ids["notes"]], "applied")
        self.assertEqual(st[self.ids["customer"]], "stale")
        self.assertEqual(st[self.ids["vendor"]], "pending")
        self.assertEqual(st[self.ids["newsletter"]], "approved")


if __name__ == "__main__":
    unittest.main()
