"""tools/tenant_probe.py against the SIMULATED Graph: proves the probe detects leaks; says nothing about a real tenant."""
import unittest
from unittest import mock

from tools import tenant_probe
from tests import fake_graph


class TestTenantProbe(unittest.TestCase):
    def test_both_grant_types_pass_when_boundary_holds(self):
        for g in ("site", "list"):
            self.assertEqual(tenant_probe.self_test(g)["summary"], {"file_access": "pass", "label_retrieval": "pass"})

    def test_detects_sibling_library_leak_under_list_grant(self):
        orig = fake_graph.FakeGraph.start

        def leaky_start(fg):  # simulate a tenant where the sibling library is (wrongly) readable
            fg.allowed_drives.add("drv-sib")
            return orig(fg)
        with mock.patch.object(fake_graph.FakeGraph, "start", leaky_start):
            ev = tenant_probe.self_test("list")
        self.assertEqual(ev["summary"]["file_access"], "fail")
        self.assertEqual(ev["summary"]["label_retrieval"], "fail")
        self.assertEqual({r["check"] for r in ev["results"] if r["outcome"] == "fail"},
                         {"drive_sibling_list", "item_sibling_content", "label_sibling"})

    def test_refuses_tenant_wide_token(self):
        orig = fake_graph.FakeGraph.start

        def broad(fg):
            fg.roles = ["Sites.Selected", "Files.Read.All"]
            return orig(fg)
        with mock.patch.object(fake_graph.FakeGraph, "start", broad):
            ev = tenant_probe.self_test("site")
        self.assertIn("aborted", ev)
        self.assertEqual(ev["results"], [])
        self.assertNotIn("sig", str(ev["token_claims"]))


if __name__ == "__main__":
    unittest.main()
