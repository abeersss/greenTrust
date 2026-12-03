"""Browser sign-in (authorization code + PKCE) through the real web UI and server, against a
SIMULATED identity provider (tests/fake_entra.py) on loopback. Real RS256 validation via JWKS fetched
over HTTP. Not Microsoft Entra ID: proves the client flow and backend enforcement, not the tenant."""
import json
import os
import shutil
import subprocess
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer

from gtcc.auth import EntraValidator, spa_config
from gtcc.server import App, make_handler
try:  # fake_entra signs tokens with the test-only `cryptography` package
    from tests.fake_entra import FakeEntra
except ImportError:
    FakeEntra = None
from tests.helpers import fresh

TENANT, SPA, API = "11111111-2222-4333-8444-555555555555", "22222222-0000-4000-8000-0000000000aa", "33333333-0000-4000-8000-0000000000bb"
HERE = os.path.dirname(os.path.abspath(__file__))


def _node_playwright():
    node, npm = shutil.which("node"), shutil.which("npm")  # which() finds npm.cmd on Windows
    if FakeEntra is None or not node or not npm:
        return None
    root = subprocess.run([npm, "root", "-g"], capture_output=True, text=True).stdout.strip()
    ok = subprocess.run([node, "-e", "require('playwright')"], env={**os.environ, "NODE_PATH": root}, capture_output=True).returncode == 0
    return (node, root) if ok else None


@unittest.skipUnless(_node_playwright(), "needs node + playwright and the cryptography package")
class TestEntraBrowserSignIn(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        s = fresh()
        for pid, oid in (("u-steward-sara", "oid-sara"), ("u-champion", "oid-omar")):
            s.db.execute("UPDATE person SET entra_oid=? WHERE id=?", (oid, pid))
        s.scan(s.person("u-champion"), "mock-sp")
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), None)
        port = cls.httpd.server_address[1]
        app_origin = f"http://127.0.0.1:{port}"
        cls.idp = FakeEntra(TENANT, SPA, API, [app_origin + "/"]).start()
        validator = EntraValidator(TENANT, [API], jwks_url=f"{cls.idp.base}/{TENANT}/discovery/v2.0/keys")
        spa = spa_config(TENANT, SPA, f"api://{API}/access_as_user", authority=cls.idp.base)
        cls.httpd.RequestHandlerClass = make_handler(App(s.db_path, validator=validator, spa=spa))
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()
        node, root = _node_playwright()
        cls.shot = os.environ.get("GTCC_EVIDENCE_SHOT") or os.path.join(tempfile.mkdtemp(), "entra_signin_steward.png")
        p = subprocess.run([node, os.path.join(HERE, "browser", "entra_signin.js"), app_origin, cls.idp.base, cls.shot],
                           env={**os.environ, "NODE_PATH": root}, capture_output=True, text=True, timeout=180)
        cls.out = json.loads(p.stdout.strip().splitlines()[-1]) if p.stdout.strip() else {"fatal": p.stderr[-2000:]}

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.idp.stop()

    def test_no_fatal_or_page_errors(self):
        self.assertNotIn("fatal", self.out, self.out.get("fatal"))
        expected_refusals = [e for e in self.out["errors"] if "status of 401" in e or "status of 403" in e]  # deliberate denials
        self.assertEqual([e for e in self.out["errors"] if e not in expected_refusals], [])

    def test_unauthenticated_is_refused(self):
        self.assertEqual(self.out["unauth"]["queueStatus"], 401)
        self.assertFalse(self.out["unauth"]["demoPickerVisible"])

    def test_steward_signs_in_and_decides(self):
        st = self.out["steward"]
        self.assertIn("Sara", st["signedInAs"])
        self.assertFalse(st["urlHasCode"])
        self.assertFalse(st["tokenInLocalStorage"])
        self.assertTrue(st["tokenInSessionStorage"])
        self.assertTrue(st["walkthroughHidden"])
        self.assertIn("Approved", st["cardAfter"])
        self.assertTrue(self.out["afterSignOut"]["signInShown"] and self.out["afterSignOut"]["sessionCleared"])

    def test_backend_refuses_wrong_role(self):
        self.assertIn("Champion", self.out["champion"]["signedInAs"])
        self.assertIn("role_champion_lacks_review.decide", self.out["champion"]["decideToast"])  # refused server-side

    def test_no_role_and_unprovisioned_are_refused(self):
        self.assertIn("no GreenTrust app role", self.out["norole"]["error"])
        self.assertIn("not provisioned", self.out["stranger"]["error"])
        self.assertFalse(self.out["norole"]["appVisible"] or self.out["stranger"]["appVisible"])

    def test_forged_redirect_rejected_without_token_request(self):
        self.assertIn("did not match", self.out["forged"]["error"])
        self.assertEqual([x for x in self.idp.log if x == ("token", "rejected")], [])


if __name__ == "__main__":
    unittest.main()
