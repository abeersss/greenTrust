"""tools/pilot_scan.py rehearsal through the platform against the SIMULATED Graph (not Microsoft 365)."""
import tempfile
import unittest

from tools import pilot_scan


class TestPilotScanRehearsal(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.res = pilot_scan.self_test(tempfile.mkdtemp())

    def test_every_expected_outcome_and_nested_folder(self):
        b = self.res["baseline"]
        self.assertEqual([(i["path"], i["outcome"]) for i in b["items"] if i["outcome"] != "pass"], [])
        self.assertIn("/Finance/2026/nested.docx", [i["path"] for i in b["items"]])
        self.assertEqual([f["path"] for f in b["summary"]["skipped_folders"]], ["/HR-restricted"])
        self.assertTrue(all(i.get("graph_request_id") for i in b["items"]))

    def test_unlabeled_and_unextractable_are_distinct(self):
        st = {i["path"]: i["label_status"] for i in self.res["baseline"]["items"]}
        self.assertEqual((st["/unlabeled.docx"], st["/protected-dke.xlsx"]), ("unlabeled", "extraction_failed"))

    def test_downgrade_needs_human_reason(self):
        self.assertTrue(self.res["baseline"]["downgrade_guard"])
        self.assertTrue(all(g["result"].startswith("pass") for g in self.res["baseline"]["downgrade_guard"]))

    def test_label_only_change_invalidates_and_new_label_maps(self):
        r = self.res["recheck"]
        self.assertEqual(r["decision_invalidated"]["reasons"], ["existing_label_changed"])
        self.assertEqual(r["new_label_after_rescan"]["outcome"], "pass")
        types = [e["event_type"] for e in r["audit_trail"]]
        self.assertLess(types.index("review_confirm"), types.index("decision_marked_stale"))
        self.assertTrue(any(e["event_type"] == "label_mapping_resolved" for e in r["mapping_audit"]))
        self.assertEqual(r["summary"]["audit_ok"], {"ok": True})

    def test_read_only_and_boundary(self):
        b = self.res["baseline"]
        self.assertEqual(b["graph_methods_seen"], ["GET", "POST"])
        self.assertEqual(b["sibling_drive_calls"], [])


if __name__ == "__main__":
    unittest.main()
