"""Label outcomes, label mapping, revisions, and the Graph connector (against a SIMULATED Graph)."""
import os
import unittest

from gtcc import seed
from gtcc.graph import ClientSecretCredential, GraphClient, GraphConnector, parse_extract_response
from gtcc.service import Forbidden, Invalid
from tests.fake_graph import TENANT, FakeGraph
from tests.helpers import fresh, scanned

L_CONF = "a1000000-0000-4000-8000-000000000003"
DOCX = b"PK"  # extraction outcome irrelevant for these tests


def connector(fg, drive="drive-A", sleep=None, max_retries=4):
    cred = ClientSecretCredential(TENANT, "client", "secret", authority=fg.base)
    sleeps = []
    client = GraphClient(cred, base_url=fg.base + "/v1.0", sleep=sleep or sleeps.append, max_retries=max_retries)
    return GraphConnector(client, "site-A", drive, TENANT), sleeps


class TestMockLabelOutcomes(unittest.TestCase):
    """Mock SharePoint library (simulated responses in documented Graph v1.0 shapes)."""

    @classmethod
    def setUpClass(cls):
        cls.s, cls.p = scanned()

    def status(self, name):
        return self.p[name]["asset_version"]["label_status"], self.p[name]["asset_version"]["existing_label"], self.p[name]["flags"]

    def test_distinct_outcomes(self):
        self.assertEqual(self.status("payroll_march_2026.docx"), ("unlabeled", None, []))
        self.assertEqual(self.status("board_minutes_q3_2026.md")[:2], ("labeled", "confidential"))
        st, lvl, flags = self.status("q4_forecast_protected.docx")  # encrypted label: label readable, content not
        self.assertEqual((st, lvl), ("labeled", "confidential"))
        self.assertIn("unreadable", flags)
        st, lvl, flags = self.status("merger_model_dke.xlsx")
        self.assertEqual((st, lvl), ("extraction_failed", None))
        self.assertIn("label_unavailable", flags)
        self.assertEqual(self.p["merger_model_dke.xlsx"]["asset_version"]["label_detail"]["code"], "fileDoubleKeyEncrypted")
        st, _, flags = self.status("hr_case_restricted.docx")
        self.assertEqual(st, "access_denied")
        self.assertIn("access_denied", flags)
        self.assertEqual(self.status("scanned_agreement.pdf")[0], "unsupported")
        self.assertEqual(self.status("partner_brief_external.docx")[0], "foreign_label_only")
        self.assertIn("label_unavailable", self.status("partner_brief_external.docx")[2])
        st, lvl, flags = self.status("legacy_finance_note.docx")
        self.assertEqual((st, lvl), ("unmapped", None))
        self.assertIn("label_unmapped", flags)

    def test_none_of_the_failure_cases_reads_as_unlabeled(self):
        for name in ("merger_model_dke.xlsx", "hr_case_restricted.docx", "scanned_agreement.pdf", "partner_brief_external.docx", "legacy_finance_note.docx"):
            self.assertNotEqual(self.status(name)[0], "unlabeled", name)

    def test_revision_identifiers_recorded(self):
        av = self.p["customer_list.txt"]["asset_version"]
        self.assertEqual(av["version"], '"{MOCK-0009},1"')
        self.assertEqual(av["content_tag"], '"c:{MOCK-0009},1"')
        self.assertEqual(len(av["content_hash"]), 16)


class TestMappingAndRevisions(unittest.TestCase):
    def setUp(self):
        self.s, self.p = scanned()
        self.admin, self.sara = self.s.person("u-admin"), self.s.person("u-steward-sara")

    def test_unmapped_label_is_queued_and_human_resolvable(self):
        pending = [m for m in self.s.label_mappings() if m["status"] == "pending"]
        self.assertEqual([m["label_guid"] for m in pending], ["a1000000-0000-4000-8000-000000000005"])
        pid = self.p["legacy_finance_note.docx"]["id"]
        with self.assertRaises(Invalid):  # flagged -> reason required
            self.s.decide(self.sara, pid, "confirm")
        from gtcc.service import Forbidden
        with self.assertRaises(Forbidden):
            self.s.set_label_mapping(self.sara, "a1000000-0000-4000-8000-000000000005", "confidential")
        self.s.set_label_mapping(self.admin, "a1000000-0000-4000-8000-000000000005", "confidential", "Retired finance label = Confidential")
        r = self.s.scan(self.s.person("u-champion"), "mock-sp")
        new = next(p for p in self.s.results(r["scan_run_id"])["proposals"] if p["asset"]["name"] == "legacy_finance_note.docx")
        self.assertEqual((new["asset_version"]["label_status"], new["asset_version"]["existing_label"], new["flags"]), ("labeled", "confidential", []))
        ev = self.s.audit_events(self.admin, {"event_type": "label_mapping_resolved"})[0]
        self.assertEqual(ev["final_label"], "confidential")

    def test_label_change_without_content_change_invalidates_decision(self):
        pr = self.p["press_release_product_launch.txt"]
        self.s.decide(self.sara, pr["id"], "confirm")
        self.s.simulate_external_edit(self.admin, "mock-sp", pr["asset"]["external_id"])  # v2: label Public -> General
        with self.assertRaises(Invalid) as cm:
            self.s.apply(self.sara, pr["id"])
        self.assertIn("stale", str(cm.exception))
        stale = self.s.audit_events(self.sara, {"event_type": "decision_marked_stale"})[0]
        self.assertEqual(stale["details"]["reasons"], ["existing_label_changed"])
        r = self.s.scan(self.s.person("u-champion"), "mock-sp")
        new = next(p for p in self.s.results(r["scan_run_id"])["proposals"] if p["asset"]["name"] == "press_release_product_launch.txt")
        self.assertEqual(new["asset_version"]["existing_label"], "internal")
        self.assertEqual(new["asset_version"]["content_tag"], pr["asset_version"]["content_tag"])  # cTag unchanged
        self.assertNotEqual(new["asset_version"]["version"], pr["asset_version"]["version"])      # eTag changed
        self.assertIn("existing_label_conflict", new["flags"])

    def test_decision_stays_tied_to_reviewed_revision(self):
        cust = self.p["customer_list.txt"]
        self.s.decide(self.sara, cust["id"], "confirm")
        self.s.simulate_external_edit(self.admin, "mock-sp", cust["asset"]["external_id"])
        r = self.s.scan(self.s.person("u-champion"), "mock-sp")
        new = next(p for p in self.s.results(r["scan_run_id"])["proposals"] if p["asset"]["name"] == "customer_list.txt")
        old = self.s._proposal(cust["id"])
        self.assertEqual(old["decisions"][0]["snapshot"]["version"], '"{MOCK-0009},1"')
        self.assertIn(old["status"], ("stale", "superseded"))
        self.assertEqual(new["asset_version"]["version"], '"{MOCK-0009},2"')
        self.assertEqual(new["decisions"], [])


class TestParse(unittest.TestCase):
    def test_documented_shape_and_tenant_filter(self):
        body = {"value": {"labels": [{"sensitivityLabelId": "x", "assignmentMethod": "privileged", "tenantId": "other"},
                                     {"sensitivityLabelId": L_CONF, "assignmentMethod": "auto", "tenantId": TENANT}]}}
        r = parse_extract_response(body, TENANT)
        self.assertEqual((r["status"], r["label_id"], r["assignment_method"], r["foreign_labels"]), ("labeled", L_CONF, "auto", 1))
        self.assertEqual(parse_extract_response({"value": {"labels": []}}, TENANT)["status"], "unlabeled")


class TestGraphConnectorSimulated(unittest.TestCase):
    """SIMULATED Graph server on loopback; exercises the real HTTP client code paths."""

    def setUp(self):
        self.fg = FakeGraph()
        lab = [{"sensitivityLabelId": L_CONF, "assignmentMethod": "standard", "tenantId": TENANT}]
        self.fg.add_item("drive-A", "site-A", "i1", "labelled.docx", DOCX, labels=lab)
        self.fg.add_item("drive-A", "site-A", "i2", "plain.docx", DOCX)
        self.fg.add_item("drive-A", "site-A", "i3", "dke.xlsx", DOCX, error=(423, "fileDoubleKeyEncrypted"))
        self.fg.add_item("drive-A", "site-A", "i4", "notes.txt", b"hello")
        self.fg.add_item("drive-A", "site-A", "i5", "unique.docx", DOCX, forbidden=True)
        self.fg.add_item("drive-B", "site-A", "j1", "sibling.docx", DOCX, labels=lab)
        self.fg.add_item("drive-C", "site-B", "k1", "other.docx", DOCX, labels=lab)
        self.fg.allowed_drives, self.fg.allowed_sites = {"drive-A"}, {"site-A"}
        self.fg.start()

    def tearDown(self):
        self.fg.stop()

    def test_list_follows_paging_and_labels(self):
        con, _ = connector(self.fg)
        items = con.list_items()
        self.assertEqual([i["name"] for i in items], ["labelled.docx", "plain.docx", "dke.xlsx", "notes.txt", "unique.docx"])
        got = {i["name"]: con.read_label(i["external_id"]) for i in items}
        self.assertEqual((got["labelled.docx"]["status"], got["labelled.docx"]["label_id"]), ("labeled", L_CONF))
        self.assertTrue(got["labelled.docx"]["request_id"])
        self.assertEqual(got["plain.docx"]["status"], "unlabeled")
        self.assertEqual((got["dke.xlsx"]["status"], got["dke.xlsx"]["code"], got["dke.xlsx"]["http_status"]),
                         ("extraction_failed", "fileDoubleKeyEncrypted", 423))
        self.assertEqual(got["notes.txt"]["status"], "unsupported")
        self.assertFalse(any(c["path"].endswith("i4/extractSensitivityLabels") for c in con.g.calls))  # not called for .txt
        self.assertEqual(got["unique.docx"]["status"], "access_denied")

    def test_boundary_sibling_library_and_other_site_denied(self):
        from gtcc.connectors import AccessDenied
        for drive in ("drive-B", "drive-C"):
            con, _ = connector(self.fg, drive)
            with self.assertRaises(AccessDenied):
                con.list_items()
            self.assertEqual(con.read_label("j1" if drive == "drive-B" else "k1")["status"], "access_denied")

    def test_429_honours_retry_after_without_duplicates(self):
        con, sleeps = connector(self.fg)
        self.fg.throttle = [(429, 7), (503, None)]
        items = con.list_items()
        self.assertEqual(len(items), 5)                      # no duplicated items across the retried page
        self.assertEqual(sleeps, [7.0, 2.0])                 # Retry-After honoured; exponential backoff when absent
        statuses = [c["status"] for c in con.g.calls]
        self.assertEqual(statuses[:3], [429, 503, 200])
        self.fg.throttle = [(429, "Wed, 21 Oct 2015 07:28:00 GMT")]  # HTTP-date in the past -> 0 s
        self.assertEqual(con.read_label("i1")["status"], "labeled")
        self.assertEqual(sleeps[-1], 0.0)

    def test_retry_exhaustion_is_an_error_not_unlabeled(self):
        con, sleeps = connector(self.fg, max_retries=2)
        con.list_items()
        self.fg.throttle = [(429, 1)] * 5
        r = con.read_label("i2")
        self.assertEqual((r["status"], r["http_status"]), ("error", 429))
        self.assertEqual(len(sleeps), 2)

    def test_scan_through_service_with_throttling_creates_one_proposal_per_item(self):
        s = fresh()
        con, sleeps = connector(self.fg)
        s.connector = lambda cid, _c=con: _c if cid == "graph-sim" else s.__class__.connector(s, cid)
        s.db.execute("INSERT INTO collection (id,name,connector_kind,config,owner_id,steward_id) VALUES ('graph-sim','sim','graph','{}','u-owner-noura','u-steward-sara')")
        s.db.execute("UPDATE person SET scopes='[\"mock-sp\",\"graph-sim\"]' WHERE id='u-steward-sara'")
        self.fg.throttle = [(429, 1), (429, 1)]
        r = s.scan(s.person("u-champion"), "graph-sim")
        props = s.results(r["scan_run_id"])["proposals"]
        self.assertEqual(len(props), 5)
        self.assertEqual(len({p["asset"]["id"] for p in props}), 5)
        by = {p["asset"]["name"]: p for p in props}
        self.assertEqual(by["labelled.docx"]["asset_version"]["existing_label"], "confidential")
        self.assertEqual(by["dke.xlsx"]["asset_version"]["label_status"], "extraction_failed")
        self.assertEqual(by["unique.docx"]["flags"], ["access_denied"])
        self.assertEqual(sleeps, [1.0, 1.0])


if __name__ == "__main__":
    unittest.main()


class TestGraphCollection(unittest.TestCase):
    """Service-level scan of a `graph` collection against the SIMULATED Graph (tests/fake_graph.py)."""

    def test_graph_collection_scan_and_no_secret_in_db(self):
        import os
        from unittest import mock
        from tests.fake_graph import FakeGraph, TENANT
        fg = FakeGraph()
        conf = "a1000000-0000-4000-8000-000000000003"
        fg.add_item("drv-ok", "site-ok", "i1", "payroll_note.docx", b"payroll salary", labels=[{"sensitivityLabelId": conf, "assignmentMethod": "standard", "tenantId": TENANT}])
        fg.add_item("drv-ok", "site-ok", "i2", "plain.txt", b"hello")
        fg.allowed_drives, fg.allowed_sites = {"drv-ok"}, {"site-ok"}
        fg.start()
        try:
            s = fresh()
            cfg = {"tenant_id": TENANT, "client_id": "test-app", "site_id": "site-ok", "drive_id": "drv-ok",
                   "credential": {"type": "secret_env", "env": "GTCC_TEST_SECRET"}, "graph_base": fg.base + "/v1.0", "authority": fg.base}
            for bad in ({**cfg, "client_secret": "x"}, {**cfg, "graph_base": "https://graph.example.net/v1.0"}, {k: v for k, v in cfg.items() if k != "drive_id"}):
                with self.assertRaises(Invalid):
                    s.add_graph_collection(s.person("u-admin"), "bad", bad, "u-steward-sara", "u-owner-noura")
            with self.assertRaises(Forbidden):
                s.add_graph_collection(s.person("u-champion"), "x", cfg)
            c = s.add_graph_collection(s.person("u-admin"), "Pilot library (simulated)", cfg, "u-steward-sara", "u-owner-noura")
            with mock.patch.dict(os.environ, {"GTCC_TEST_SECRET": "sekret-value-123"}):
                r = s.scan(s.person("u-champion"), c["id"])
            self.assertEqual(r["items"], 2)
            props = {p["asset"]["name"]: p for p in s.results(r["scan_run_id"])["proposals"]}
            self.assertEqual((props["payroll_note.docx"]["asset_version"]["label_status"], props["payroll_note.docx"]["asset_version"]["existing_label"]), ("labeled", "confidential"))
            self.assertEqual(props["plain.txt"]["asset_version"]["label_status"], "unsupported")  # .txt: no label call made
            self.assertIn(c["id"], s.person("u-steward-sara")["scopes"])
            dump = "\n".join(s.db.iterdump())
            self.assertNotIn("sekret-value-123", dump)
            self.assertFalse([x for x in fg.log if x[0] not in ("GET", "POST")])
            self.assertFalse([x for x in fg.log if x[0] == "POST" and not x[1].endswith(("/extractSensitivityLabels", "/token"))])
        finally:
            fg.stop()


class TestNestedFolders(unittest.TestCase):
    """GraphConnector recursion against the SIMULATED Graph."""

    def setUp(self):
        self.fg = FakeGraph()
        D, S = "drv", "site"
        self.fg.add_item(D, S, "r1", "root.docx", b"a")
        self.fg.add_folder(D, S, "f1", "A")
        for n in range(3):  # paging inside a folder (page_size 2)
            self.fg.add_item(D, S, f"a{n}", f"a{n}.docx", b"b", parent="f1")
        self.fg.add_folder(D, S, "f2", "B", parent="f1")
        self.fg.add_item(D, S, "b1", "deep.docx", b"c", parent="f2")
        self.fg.add_folder(D, S, "fx", "Denied", forbidden=True)
        self.fg.allowed_drives = {D}
        self.fg.start()
        self.addCleanup(self.fg.stop)
        cred = ClientSecretCredential(TENANT, "app", "x", authority=self.fg.base)
        self.client = GraphClient(cred, base_url=self.fg.base + "/v1.0", sleep=lambda s: None)

    def test_recursive_paths_paging_and_denied_subfolder(self):
        con = GraphConnector(self.client, "site", "drv", TENANT)
        paths = sorted(i["path"] for i in con.list_items())
        self.assertEqual(paths, ["/A/B/deep.docx", "/A/a0.docx", "/A/a1.docx", "/A/a2.docx", "/root.docx"])
        self.assertEqual([(f["path"], f["http_status"]) for f in con.skipped_folders], [("/Denied", 403)])
        self.assertTrue(con.skipped_folders[0]["request_id"])

    def test_depth_limit_is_recorded_not_silent(self):
        con = GraphConnector(self.client, "site", "drv", TENANT, max_depth=1)
        self.assertNotIn("/A/B/deep.docx", [i["path"] for i in con.list_items()])
        self.assertIn({"path": "/A/B", "code": "max_depth_reached"}, con.skipped_folders)

    def test_non_recursive_mode_and_denied_root(self):
        con = GraphConnector(self.client, "site", "drv", TENANT, recursive=False)
        self.assertEqual([i["path"] for i in con.list_items()], ["/root.docx"])
        from gtcc.connectors import AccessDenied
        with self.assertRaises(AccessDenied):
            GraphConnector(self.client, "site", "other-drive", TENANT).list_items()
