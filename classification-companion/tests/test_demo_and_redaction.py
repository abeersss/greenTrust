"""Customer-demo launcher (SIMULATED SharePoint) and evidence redaction for the administrator handoff."""
import json
import os
import tempfile
import unittest

from gtcc import seed
from gtcc.service import Invalid, Service
from tools import demo_rehearsal, pilot_scan, redact_evidence


class TestDemoRehearsal(unittest.TestCase):
    def test_demo_collection_shows_every_scripted_beat(self):
        fg, _, lab = pilot_scan.rehearsal_graph()
        fg.start()
        try:
            db = os.path.join(tempfile.mkdtemp(), "demo.sqlite3")
            cid = demo_rehearsal.prepare(db, fg)
            s = Service(db, seed.BASE_DIR)
            run = s.scan(s.person("u-champion"), cid)
            by = {p["asset"]["name"]: p for p in s.results(run["scan_run_id"])["proposals"]}
            self.assertEqual(by["nested.docx"]["asset"]["path"], "/Finance/2026/nested.docx")
            self.assertEqual(by["protected-dke.xlsx"]["asset_version"]["label_status"], "extraction_failed")
            self.assertIn("label_unavailable", by["protected-dke.xlsx"]["flags"])
            self.assertIn("would_downgrade", by["downgrade-check.docx"]["flags"])
            self.assertEqual(run["summary"].get("skipped_folders"), 1)
            sara = s.person("u-steward-sara")  # the scripted refusal: a downgrade cannot be confirmed without a reason
            with self.assertRaises(Invalid):
                s.decide(sara, by["downgrade-check.docx"]["id"], "confirm", None, "")
            s.decide(sara, by["labeled.docx"]["id"], "confirm", None, "")
            fg.change_label(pilot_scan.REHEARSAL_DRIVE, "f-lab", lab(pilot_scan.REHEARSAL_LABELS["internal"]))
            self.assertTrue(s.refresh_staleness())
            self.assertTrue(s.verify_audit_chain()["ok"])
        finally:
            fg.stop()

    def test_normal_relaunch_keeps_decisions_and_reconnects_the_simulated_library(self):
        db = os.path.join(tempfile.mkdtemp(), "demo.sqlite3")
        fg, _, _ = pilot_scan.rehearsal_graph()
        fg.start()
        try:
            cid = demo_rehearsal.prepare(db, fg)
            s = Service(db, seed.BASE_DIR)
            run = s.scan(s.person("u-champion"), cid)
            by = {p["asset"]["name"]: p for p in s.results(run["scan_run_id"])["proposals"]}
            s.decide(s.person("u-steward-sara"), by["labeled.docx"]["id"], "confirm", None, "")
            audit_before = len(s.audit_events(s.person("u-auditor")))
            s.db.close()
        finally:
            fg.stop()
        fg2, _, _ = pilot_scan.rehearsal_graph()  # a new launch: new loopback port, same fictional library
        fg2.start()
        try:
            self.assertEqual(demo_rehearsal.reconnect(db, fg2), cid)
            s = Service(db, seed.BASE_DIR)
            self.assertGreaterEqual(len(s.audit_events(s.person("u-auditor"))), audit_before)  # nothing was wiped
            self.assertFalse(s.refresh_staleness())  # deterministic eTags: the kept decision is still current
            self.assertIn("labeled.docx", [p["asset"]["name"] for p in s.queue({"status": "approved"})])
            self.assertTrue(s.scan(s.person("u-champion"), cid)["items"] >= 5)  # the stored endpoint now points at fg2
            self.assertTrue(s.verify_audit_chain()["ok"])
        finally:
            fg2.stop()


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


class TestRedaction(unittest.TestCase):
    TID, LABEL, REQ = "6f1c2a3b-1111-4222-8333-944455556666", "7a7a7a7a-0000-4000-8000-0000000000c1", "0b0b0b0b-1234-4abc-8def-0123456789ab"

    def write(self, d, name, obj):
        p = os.path.join(d, name)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(obj, f)
        return p

    def test_consistent_placeholders_keep_constants_and_map_stays_local(self):
        d = tempfile.mkdtemp()
        a = self.write(d, "probe_site.json", {
            "token_claims": {"tid": self.TID, "roles": ["Sites.Selected"]}, "permission_id": "883ea226-0bf2-4a8f-9f9d-92c9162a727d",
            "results": [{"path": f"/sites/contoso.sharepoint.com,{self.TID},{self.LABEL}", "request_ids": [self.REQ],
                         "drive": "b!AbCdEfGhIjKlMnOpQrStUvWxYz012345", "item": "01ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",
                         "expected_label_id": self.LABEL, "returned_label_id": self.LABEL.upper(), "user": "admin@contoso.onmicrosoft.com"}]})
        b = self.write(d, "pilot_site_baseline.json", {"tenant": self.TID})
        out, mp = os.path.join(d, "redacted"), os.path.join(d, "pilot", "map.json")
        redact_evidence.main([a, b, "--out-dir", out, "--map", mp])
        ra = read(os.path.join(out, "probe_site.json"))
        rb = json.loads(read(os.path.join(out, "pilot_site_baseline.json")))
        for real in (self.TID, self.LABEL, self.REQ, "contoso", "b!AbCd", "01ABCDEF"):
            self.assertNotIn(real, ra)
        r = json.loads(ra)["results"][0]
        self.assertEqual(r["expected_label_id"], r["returned_label_id"])  # equality survives redaction
        self.assertEqual(rb["tenant"], json.loads(ra)["token_claims"]["tid"])  # consistent across files
        self.assertIn("883ea226-0bf2-4a8f-9f9d-92c9162a727d", ra)
        self.assertEqual(json.loads(read(mp))[self.REQ], r["request_ids"][0])  # admin can map back for Microsoft support

    def test_entra_sign_in_log_location_and_ip_removed_but_mfa_evidence_kept(self):
        d = tempfile.mkdtemp()
        p = self.write(d, "signin.json", {
            "id": self.REQ, "userPrincipalName": "gtcc.steward@cyberabeertest.onmicrosoft.com", "ipAddress": "203.0.113.45",
            "location": {"city": "Riyadh", "state": "Riyadh", "countryOrRegion": "SA", "geoCoordinates": {"latitude": 24.7, "longitude": 46.7}},
            "authenticationRequirement": "multiFactorAuthentication",
            "authenticationDetails": [{"authenticationMethod": "Password", "succeeded": True},
                                      {"authenticationMethod": "Mobile app notification", "succeeded": True}],
            "appliedConditionalAccessPolicies": [{"displayName": "GTCC-Pilot-API: require MFA", "result": "success"}],
            "note": "client at 198.51.100.7", "decision": {"state": "stale"}})
        out = os.path.join(d, "o")
        redact_evidence.main([p, "--out-dir", out, "--map", os.path.join(d, "m.json")])
        raw = read(os.path.join(out, "signin.json"))
        for real in ("203.0.113.45", "198.51.100.7", "Riyadh", "24.7", "cyberabeertest", "gtcc.steward"):
            self.assertNotIn(real, raw)
        r = json.loads(raw)
        self.assertEqual((r["authenticationRequirement"], r["appliedConditionalAccessPolicies"][0]["result"], r["decision"]["state"]),
                         ("multiFactorAuthentication", "success", "stale"))
        self.assertEqual(r["authenticationDetails"][1]["authenticationMethod"], "Mobile app notification")

    def test_refuses_tokens_and_keys(self):
        d = tempfile.mkdtemp()
        for name, obj in (("t.json", {"x": "eyJhbGciOiJSUzI1NiJ9.eyJ0aWQiOiIxMjM0NTY3ODkwIn0.sig"}),
                          ("k.json", {"k": "-----BEGIN PRIVATE KEY-----"}), ("s.json", {"client_secret": "x"})):
            p = self.write(d, name, obj)
            with self.subTest(name=name), self.assertRaises(SystemExit):
                redact_evidence.main([p, "--out-dir", os.path.join(d, "o"), "--map", os.path.join(d, "m.json")])
        self.assertFalse(os.path.exists(os.path.join(d, "o")))


if __name__ == "__main__":
    unittest.main()
