"""SIMULATED Microsoft Graph + token endpoint on 127.0.0.1 for tests. Not a Microsoft service.

Reproduces the documented v1.0 shapes for the calls GraphConnector makes, a site/library
permission boundary (one approved drive; everything else 403), extractSensitivityLabels errors,
and scripted throttling (429/503 with or without Retry-After).
"""
import base64
import json
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

TENANT = "00000000-0000-4000-8000-00000000c0de"


def fake_jwt(claims):
    enc = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).rstrip(b"=").decode()
    return f"{enc({'alg': 'none', 'typ': 'JWT'})}.{enc(claims)}.sig"


class FakeGraph:
    def __init__(self):
        self.drives = {}          # drive_id -> {"site": site_id, "items": {id: {...}}}
        self.allowed_drives = set()
        self.allowed_sites = set()
        self.throttle = []        # queue of (status, retry_after or None) to return before serving
        self.log = []             # (method, path, status)
        self.roles = ["Sites.Selected"]
        self.page_size = 2

    def add_item(self, drive, site, item_id, name, content=b"", labels=None, error=None, e_tag=1, c_tag=1, forbidden=False, parent=None):
        d = self.drives.setdefault(drive, {"site": site, "items": {}})
        d["items"][item_id] = {"id": item_id, "name": name, "content": content, "labels": labels or [], "error": error,
                               "eTag": f'"{{{item_id}}},{e_tag}"', "cTag": f'"c:{{{item_id}}},{c_tag}"', "forbidden": forbidden,
                               "parent": parent, "is_folder": False}

    def add_folder(self, drive, site, folder_id, name, parent=None, forbidden=False):
        d = self.drives.setdefault(drive, {"site": site, "items": {}})
        d["items"][folder_id] = {"id": folder_id, "name": name, "content": b"", "labels": [], "error": None, "eTag": f'"{{{folder_id}}},1"',
                                 "cTag": "", "forbidden": forbidden, "parent": parent, "is_folder": True}

    def change_label(self, drive, item_id, labels):
        """Label-only change: eTag advances, cTag (content) does not — as SharePoint is expected to behave (to be confirmed live)."""
        it = self.drives[drive]["items"][item_id]
        it["labels"] = labels
        n = int(it["eTag"].rsplit(",", 1)[1].rstrip('"')) + 1
        it["eTag"] = f'"{{{item_id}}},{n}"'

    def _children_body(self, drive_id, drive, parent, query, host, path):
        items = [i for i in drive["items"].values() if i["parent"] == parent]
        skip = int(query.partition("skip=")[2] or "0")
        page = items[skip:skip + self.page_size]
        body = {"value": [{"id": i["id"], "name": i["name"], "eTag": i["eTag"], **({"folder": {"childCount": 0}} if i["is_folder"] else
                           {"cTag": i["cTag"], "size": len(i["content"]), "file": {}}),
                           "parentReference": {"driveId": drive_id}} for i in page]}
        if skip + self.page_size < len(items):
            body["@odata.nextLink"] = f"http://{host}{path}?skip={skip + self.page_size}"
        return body

    def start(self):
        fg = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def _send(self, code, body=None, headers=None, raw=None):
                data = raw if raw is not None else json.dumps(body or {}).encode()
                self.send_response(code)
                self.send_header("request-id", str(uuid.uuid4()))
                self.send_header("Content-Type", "application/octet-stream" if raw is not None else "application/json")
                for k, v in (headers or {}).items():
                    self.send_header(k, v)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                fg.log.append((self.command, urlparse(self.path).path, code))

            def do_POST(self):
                self._route()

            def do_GET(self):
                self._route()

            def _route(self):
                n = int(self.headers.get("Content-Length") or 0)
                if n:
                    self.rfile.read(n)
                path = urlparse(self.path).path
                if path.endswith("/oauth2/v2.0/token"):
                    return self._send(200, {"access_token": fake_jwt({"tid": TENANT, "roles": fg.roles, "appid": "test-app"}), "expires_in": 3600})
                if fg.throttle:
                    status, ra = fg.throttle.pop(0)
                    return self._send(status, {"error": {"code": "TooManyRequests" if status == 429 else "serviceNotAvailable", "message": "throttled"}},
                                      {"Retry-After": str(ra)} if ra is not None else None)
                p = [x for x in path.split("/") if x][1:]  # strip v1.0
                if p[:1] == ["sites"] and len(p) == 2:
                    if p[1] not in fg.allowed_sites:
                        return self._send(403, {"error": {"code": "accessDenied", "message": "Access denied"}})
                    return self._send(200, {"id": p[1]})
                if p[:1] != ["drives"] or len(p) < 2:
                    return self._send(400, {"error": {"code": "invalidRequest", "message": "unsupported"}})
                drive = fg.drives.get(p[1])
                if p[1] not in fg.allowed_drives or drive is None:
                    return self._send(403, {"error": {"code": "accessDenied", "message": "Access denied"}})
                if len(p) == 2:
                    return self._send(200, {"id": p[1]})
                q = urlparse(self.path).query
                if p[2:4] == ["root", "children"]:
                    return self._send(200, fg._children_body(p[1], drive, None, q, self.headers["Host"], path))
                it = drive["items"].get(p[3]) if p[2] == "items" and len(p) > 3 else None
                if it is None:
                    return self._send(404, {"error": {"code": "itemNotFound", "message": "not found"}})
                if it["forbidden"]:
                    return self._send(403, {"error": {"code": "accessDenied", "message": "Access denied"}})
                if it["is_folder"] and len(p) == 5 and p[4] == "children":
                    return self._send(200, fg._children_body(p[1], drive, it["id"], q, self.headers["Host"], path))
                if len(p) == 4:
                    return self._send(200, {"id": it["id"], "name": it["name"], "eTag": it["eTag"], "cTag": it["cTag"], "file": {}})
                if p[4] == "content":
                    return self._send(200, raw=it["content"])
                if p[4] == "extractSensitivityLabels" and self.command == "POST":
                    if it["error"]:
                        return self._send(it["error"][0], {"error": {"code": it["error"][1], "message": "extraction error"}})
                    return self._send(200, {"value": {"@odata.type": "microsoft.graph.extractSensitivityLabelsResult", "labels": it["labels"]}})
                return self._send(400, {"error": {"code": "invalidRequest", "message": "unsupported"}})

        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), H)
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        return self

    def stop(self):
        self.httpd.shutdown()
