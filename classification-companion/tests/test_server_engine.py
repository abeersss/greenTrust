import json
import os
import threading
import unittest
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from gtcc import offline, seed
from gtcc.inference import LocalModelEngine
from gtcc.server import App, make_handler
from tests.helpers import fresh


class TestHttp(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        s = fresh(approved=False)
        cls.app = App(s.db_path)
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(cls.app))
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()

    def call(self, method, path, body=None, user="u-admin", headers=None):
        h = {"Content-Type": "application/json", "X-Demo-User": user, **(headers or {})}
        req = urllib.request.Request(self.base + path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.headers, e.read()

    def test_ui_served_with_csp_and_bilingual_assets(self):
        code, headers, body = self.call("GET", "/")
        self.assertEqual(code, 200)
        self.assertIn("default-src 'self'", headers["Content-Security-Policy"])
        _, _, i18n = self.call("GET", "/i18n.js")
        self.assertIn("قائمة المراجعة", i18n.decode("utf-8"))
        self.assertEqual(self.call("GET", "/../gtcc/service.py")[0], 404)

    def test_end_to_end_over_http(self):
        code, _, body = self.call("GET", "/api/policy")
        draft = json.loads(body)["draft"]
        for f in draft["flags"]:
            action = "dismiss_not_a_rule" if f["kind"] == "unclear" else "route_to_review"
            self.assertEqual(self.call("POST", f"/api/policy/draft/flags/{f['id']}/resolve", {"action": action})[0], 200)
        self.assertEqual(self.call("POST", "/api/policy/draft/approve", {"note": "t"})[0], 200)
        self.assertEqual(self.call("POST", "/api/scan", {"collection_id": "mock-sp"}, user="u-auditor")[0], 403)
        self.assertEqual(self.call("POST", "/api/scan", {"collection_id": "mock-sp"}, user="u-champion")[0], 200)
        q = json.loads(self.call("GET", "/api/queue?flag=unreadable")[2])
        self.assertEqual([p["asset"]["name"] for p in q], ["scanned_agreement.pdf", "q4_forecast_protected.docx", "merger_model_dke.xlsx"])
        ar = json.loads(self.call("GET", "/api/queue?level=board_restricted")[2])
        self.assertIn("محضر_اجتماع_مجلس_الإدارة.txt", [p["asset"]["name"] for p in ar])
        pid = next(p["id"] for p in ar if p["asset"]["name"] == "محضر_اجتماع_مجلس_الإدارة.txt")
        self.assertEqual(self.call("POST", f"/api/proposals/{pid}/decide", {"action": "confirm"}, user="u-champion")[0], 403)
        self.assertEqual(self.call("POST", f"/api/proposals/{pid}/apply", None, user="u-steward-sara")[0], 400)
        self.assertEqual(self.call("POST", f"/api/proposals/{pid}/decide", {"action": "confirm"}, user="u-steward-sara")[0], 200)
        self.assertEqual(self.call("POST", f"/api/proposals/{pid}/apply", None, user="u-steward-sara")[0], 200)
        code, _, body = self.call("GET", "/api/audit/export?format=csv", user="u-auditor")
        self.assertEqual(code, 200)
        self.assertIn("label_application_simulated", json.loads(body)["content"])
        self.assertEqual(self.call("POST", "/api/scan", {"collection_id": "mock-sp"}, user="u-champion",
                                   headers={"Origin": "http://evil.example"})[0], 403)
        self.assertEqual(self.call("GET", "/api/audit", user="nobody")[0], 403)


class _FakeOllama(BaseHTTPRequestHandler):
    answer = {}

    def log_message(self, *a):
        pass

    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(b"{}")

    def do_POST(self):
        self.rfile.read(int(self.headers["Content-Length"]))
        body = json.dumps({"response": json.dumps(self.answer)}).encode()
        self.send_response(200); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)


class TestLocalModelEngine(unittest.TestCase):
    def test_refuses_non_loopback_endpoint(self):
        with self.assertRaises(ValueError):
            LocalModelEngine("https://api.example.com")

    def test_falls_back_to_rules_when_unavailable(self):
        pol = fresh().current_policy()
        eng = LocalModelEngine("http://127.0.0.1:9", timeout=1)
        r = eng.propose("monthly salary and IBAN details", pol)
        self.assertEqual(r["level_id"], "confidential")
        self.assertIn("fell back", r["method"])

    def test_model_answers_are_checked_against_rules(self):
        srv = ThreadingHTTPServer(("127.0.0.1", 0), _FakeOllama)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            pol = fresh().current_policy()
            eng = LocalModelEngine(f"http://127.0.0.1:{srv.server_address[1]}")
            _FakeOllama.answer = {"level_id": "confidential", "rule_id": "R3.1", "reason": "pay data"}
            ok = eng.propose("salary list", pol)
            self.assertEqual((ok["method"], ok["flags"]), ("local-model+rules", []))
            _FakeOllama.answer = {"level_id": "public", "rule_id": "R3.4", "reason": "x"}
            self.assertIn("model_rules_disagree", eng.propose("salary list", pol)["flags"])
            _FakeOllama.answer = {"level_id": "public", "rule_id": "R9.9", "reason": "x"}
            self.assertIn("model_unverifiable", eng.propose("salary list", pol)["flags"])
        finally:
            srv.shutdown()


class TestOffline(unittest.TestCase):
    def test_static_scan_and_runtime_no_outbound(self):
        self.assertEqual(offline.static_scan(), [])
        self.assertEqual(offline.runtime_check(), [])


if __name__ == "__main__":
    unittest.main()
