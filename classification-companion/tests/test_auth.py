"""Entra-mode backend authorization with locally generated keys (SIMULATED issuer, real RS256 checks)."""
import base64
import json
import threading
import time
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

try:  # test-only dependency for the simulated RS256 issuer; the app itself needs it only in --auth entra mode
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import padding, rsa
    HAVE_CRYPTO = True
except ImportError:
    HAVE_CRYPTO = False

from gtcc.auth import EntraValidator
from gtcc.server import App, make_handler
from tests.helpers import fresh

TENANT, AUD = "11111111-2222-4333-8444-555555555555", "api://gtcc-test"


def b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


class Issuer:
    def __init__(self, kid="k1"):
        self.key, self.kid = rsa.generate_private_key(public_exponent=65537, key_size=2048), kid

    def jwks(self):
        n = self.key.public_key().public_numbers()
        return {"keys": [{"kty": "RSA", "kid": self.kid, "n": b64(n.n.to_bytes(256, "big")), "e": b64(n.e.to_bytes(3, "big"))}]}

    def token(self, **over):
        now = int(time.time())
        claims = {"iss": f"https://login.microsoftonline.com/{TENANT}/v2.0", "tid": TENANT, "aud": AUD, "oid": "oid-sara",
                  "roles": ["GTCC.Steward"], "iat": now, "nbf": now, "exp": now + 3600, **over}
        h = b64(json.dumps({"alg": "RS256", "kid": self.kid, "typ": "JWT"}).encode())
        p = b64(json.dumps(claims).encode())
        sig = self.key.sign(f"{h}.{p}".encode(), padding.PKCS1v15(), hashes.SHA256())
        return f"{h}.{p}.{b64(sig)}"


@unittest.skipUnless(HAVE_CRYPTO, "cryptography not installed (Entra-mode tests only: pip install cryptography)")
class TestEntraMode(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.iss = Issuer()
        s = fresh()
        for pid, oid in (("u-steward-sara", "oid-sara"), ("u-champion", "oid-omar"), ("u-auditor", "oid-ahmed"), ("u-admin", "oid-layla")):
            s.db.execute("UPDATE person SET entra_oid=? WHERE id=?", (oid, pid))
        s.scan(s.person("u-champion"), "mock-sp")
        cls.pid = next(p["id"] for p in s.queue() if p["asset"]["name"] == "payroll_march_2026.docx")
        validator = EntraValidator(TENANT, [AUD], fetch=lambda url: cls.iss.jwks())
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(App(s.db_path, validator=validator)))
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()

    def call(self, method, path, token=None, body=None, demo_user=None):
        h = {"Content-Type": "application/json"}
        if token:
            h["Authorization"] = "Bearer " + token
        if demo_user:
            h["X-Demo-User"] = demo_user
        req = urllib.request.Request(self.base + path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())

    def test_demo_header_is_ignored_in_entra_mode(self):
        self.assertEqual(self.call("GET", "/api/queue", demo_user="u-admin")[0], 401)
        self.assertEqual(self.call("GET", "/api/system")[1]["auth_mode"], "entra")

    def test_rejects_bad_tokens(self):
        other = Issuer()
        cases = {"bad_signature": other.token(), "bad_audience": self.iss.token(aud="api://other"),
                 "bad_tenant": self.iss.token(tid="99999999-0000-4000-8000-000000000000"),
                 "token_expired": self.iss.token(exp=int(time.time()) - 3600),
                 "bad_issuer": self.iss.token(iss="https://evil.example/v2.0")}
        for code, tok in cases.items():
            with self.subTest(code=code):
                self.assertEqual(self.call("GET", "/api/queue", tok), (401, {"error": code}))

    def test_role_required_and_enforced_by_backend(self):
        self.assertEqual(self.call("GET", "/api/queue", self.iss.token(roles=[]))[0], 403)  # signed in, no app role
        self.assertEqual(self.call("GET", "/api/queue", self.iss.token(oid="oid-unknown"))[1]["error"], "user_not_provisioned")
        omar = self.iss.token(oid="oid-omar", roles=["GTCC.Champion"])
        self.assertEqual(self.call("POST", f"/api/proposals/{self.pid}/decide", omar, {"action": "confirm"})[0], 403)
        # a token claiming Steward for a user provisioned without that collection scope is still refused
        ahmed_as_steward = self.iss.token(oid="oid-ahmed", roles=["GTCC.Steward"])
        self.assertEqual(self.call("POST", f"/api/proposals/{self.pid}/decide", ahmed_as_steward, {"action": "confirm"})[0], 403)
        sara = self.iss.token()
        self.assertEqual(self.call("POST", f"/api/proposals/{self.pid}/decide", sara, {"action": "confirm"})[0], 200)
        self.assertEqual(self.call("POST", f"/api/proposals/{self.pid}/apply", sara)[0], 200)
        auditor = self.iss.token(oid="oid-ahmed", roles=["GTCC.Auditor"])
        code, body = self.call("GET", "/api/audit?event_type=label_application_simulated", auditor)
        self.assertEqual((code, body["events"][0]["actor_id"]), (200, "u-steward-sara"))


if __name__ == "__main__":
    unittest.main()


class TestProvisioning(unittest.TestCase):
    def test_link_entra_identity_admin_only_guid_only_audited(self):
        from gtcc.service import Forbidden, Invalid
        s = fresh()
        oid = "0F8FAD5B-D9CB-469F-A165-70867728950E"
        with self.assertRaises(Forbidden):
            s.link_entra_identity(s.person("u-champion"), "u-steward-sara", oid)
        with self.assertRaises(Invalid):
            s.link_entra_identity(s.person("u-admin"), "u-steward-sara", "sara@example.org")
        self.assertEqual(s.link_entra_identity(s.person("u-admin"), "u-steward-sara", oid)["entra_oid"], oid.lower())
        s.link_entra_identity(s.person("u-admin"), "u-owner-noura", oid)  # moving an oid unlinks the previous person
        self.assertIsNone(s.person("u-steward-sara")["entra_oid"])
        self.assertEqual(len(s.audit_events(s.person("u-auditor"), {"event_type": "identity_linked"})), 2)

    def test_reset_with_sample_scan_prepares_a_review_queue(self):
        import contextlib
        import io
        import os
        import tempfile
        from gtcc import __main__ as cli
        from gtcc import seed
        from gtcc.service import Service
        db = os.path.join(tempfile.mkdtemp(), "e.sqlite3")
        with contextlib.redirect_stdout(io.StringIO()):
            cli.main(["--db", db, "reset", "--with-sample-scan"])
        s = Service(db, seed.BASE_DIR)
        self.assertTrue(s.current_policy())
        self.assertGreater(len(s.queue({})), 10)

