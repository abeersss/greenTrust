"""Regression: parallel API calls on the shared SQLite connection (found by the browser sign-in test)."""
import json
import threading
import unittest
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import ThreadingHTTPServer

from gtcc.server import App, make_handler
from tests.helpers import fresh


class TestParallelRequests(unittest.TestCase):
    def test_parallel_reads_do_not_fail(self):
        s = fresh()
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(App(s.db_path)))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        self.addCleanup(httpd.shutdown)
        base = f"http://127.0.0.1:{httpd.server_address[1]}/api/"

        def get(path):
            req = urllib.request.Request(base + path, headers={"X-Demo-User": "u-admin"})
            try:
                with urllib.request.urlopen(req) as r:
                    json.loads(r.read())
                    return r.status
            except urllib.error.HTTPError as e:
                return e.code
        paths = ["people", "system", "policy", "collections", "queue", "label-mappings"] * 25
        with ThreadPoolExecutor(16) as ex:
            codes = list(ex.map(get, paths))
        self.assertEqual(set(codes), {200})


if __name__ == "__main__":
    unittest.main()
