"""Local HTTP server (standard library). Binds to 127.0.0.1 only; serves the UI and a JSON API.

Demo identity: the browser sends `X-Demo-User: <person id>` chosen in the role switcher. This is a
SIMULATION of sign-in; production would validate Entra ID tokens instead (see README).
"""
import json
import mimetypes
import os
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from . import seed
from .auth import AuthError, role_from_claims
from .service import Forbidden, Invalid, Service

WEB_DIR = os.path.join(seed.BASE_DIR, "web")
CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'"


class App:
    def __init__(self, db_path, engine_config=None, validator=None, spa=None):
        self.db_path = db_path
        self.engine_config = engine_config
        self.validator = validator  # EntraValidator in entra mode; None = demo identities
        self.spa = spa              # auth.spa_config(...) for browser sign-in; None = API-only entra mode
        auth_origin = ""
        if spa:
            u = urlparse(spa["authority"])
            auth_origin = f" {u.scheme}://{u.netloc}"  # token endpoint is called with fetch (SPA / CORS)
        self.csp = CSP.replace("connect-src 'self'", "connect-src 'self'" + auth_origin)
        self.svc = Service(db_path, seed.BASE_DIR, engine_config)
        # One SQLite connection is shared by the threaded HTTP server; API calls are serialized so that
        # concurrent reads (e.g. the UI's parallel fetches, each validating its token) cannot interleave.
        self.lock = threading.RLock()

    def reset(self):
        self.svc = seed.reset(self.db_path, self.engine_config)


def make_handler(app: App):
    class H(BaseHTTPRequestHandler):
        server_version = "gtcc-local"

        def log_message(self, fmt, *args):
            # Method + path only; never request bodies (which may hold policy text).
            print(f"[gtcc] {self.command} {urlparse(self.path).path} -> {args[1] if len(args) > 1 else ''}")

        def _send(self, code, body, ctype="application/json; charset=utf-8"):
            data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", app.csp)
            self.end_headers()
            self.wfile.write(data)

        def _body(self):
            n = int(self.headers.get("Content-Length") or 0)
            if n > 2_000_000:
                raise Invalid("body_too_large")
            return json.loads(self.rfile.read(n) or b"{}") if n else {}

        def _actor(self):
            if app.validator is None:
                return app.svc.person(self.headers.get("X-Demo-User") or "")
            authz = self.headers.get("Authorization") or ""
            if not authz.startswith("Bearer "):
                raise AuthError("missing_bearer_token")
            claims = app.validator.validate(authz[7:])
            role = role_from_claims(claims)
            row = app.svc.db.execute("SELECT id FROM person WHERE entra_oid=?", ((claims.get("oid") or "").lower(),)).fetchone()
            if not row:
                raise AuthError("user_not_provisioned", 403)
            person = dict(app.svc.person(row["id"]))
            person["role"] = role  # the token's app role is authoritative; scopes come from the provisioned row
            return person

        def do_GET(self):
            self._dispatch("GET")

        def do_POST(self):
            self._dispatch("POST")

        def do_PUT(self):
            self._dispatch("PUT")

        def _dispatch(self, method):
            u = urlparse(self.path)
            parts = [p for p in u.path.split("/") if p]
            q = {k: v[0] for k, v in parse_qs(u.query).items()}
            try:
                if not parts or parts[0] != "api":
                    if method != "GET":
                        return self._send(405, {"error": "method_not_allowed"})
                    return self._static(u.path)
                # Same-origin guard for state-changing calls.
                if method != "GET":
                    origin = self.headers.get("Origin")
                    if origin and urlparse(origin).hostname not in ("127.0.0.1", "localhost"):
                        raise Forbidden("cross_origin")
                with app.lock:
                    result = self._api(method, parts[1:], q)
                return self._send(200, result)
            except AuthError as e:
                self._send(e.status, {"error": e.code})
            except Forbidden as e:
                self._send(403, {"error": str(e)})
            except Invalid as e:
                self._send(400, {"error": str(e)})
            except Exception as e:  # noqa
                traceback.print_exc()
                self._send(500, {"error": type(e).__name__})

        def _static(self, path):
            rel = "index.html" if path in ("", "/") else path.lstrip("/")
            full = os.path.abspath(os.path.join(WEB_DIR, rel))
            if not full.startswith(WEB_DIR + os.sep) or not os.path.isfile(full):
                return self._send(404, {"error": "not_found"})
            ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
            if ctype.startswith("text/") or ctype.endswith("javascript"):
                ctype += "; charset=utf-8"
            with open(full, "rb") as f:
                self._send(200, f.read(), ctype)

        def _api(self, m, p, q):
            s = app.svc
            if m == "GET" and p == ["system"]:
                return {**s.system_info(), "auth_mode": "entra" if app.validator else "demo"}
            if m == "GET" and p == ["auth-config"]:  # public: tells the browser how to sign in (no secrets)
                return app.spa if app.validator else {"mode": "demo"}
            if app.validator is not None:
                self._actor()  # entra mode: every other API call requires a valid token
            if m == "GET" and p == ["me"]:
                me = self._actor()
                return {k: me[k] for k in ("id", "display_name", "display_name_ar", "role", "scopes")}
            if m == "GET" and p == ["people"]:
                return s.people()
            if m == "POST" and p[:1] == ["people"] and p[2:] == ["active"]:
                s.set_person_active(self._actor(), p[1], self._body().get("active", True))
                return s.people()
            if m == "GET" and p == ["policy"]:
                ov = s.policy_overview()
                if ov["draft"]:
                    ov["draft_blockers"] = s.approval_blockers(ov["draft"])
                return ov
            if m == "GET" and p == ["policy", "sample"]:
                return {"en": seed.read_sample_policy("en"), "ar": seed.read_sample_policy("ar"), "levels": seed.LEVELS}
            if m == "POST" and p == ["policy", "draft"]:
                b = self._body()
                return s.save_draft(self._actor(), b.get("title", ""), b.get("sources", []), b.get("levels", []))
            if m == "POST" and p == ["policy", "draft", "from-current"]:
                return s.draft_from_current(self._actor())
            if m == "PUT" and p == ["policy", "draft", "levels"]:
                return s.update_levels(self._actor(), self._body().get("levels", []))
            if m == "PUT" and p[:3] == ["policy", "draft", "rules"] and len(p) == 4:
                return s.update_rule(self._actor(), p[3], self._body())
            if m == "POST" and p[:3] == ["policy", "draft", "flags"] and len(p) == 5 and p[4] == "resolve":
                b = self._body()
                return s.resolve_flag(self._actor(), p[3], b.get("action", ""), b.get("note", ""))
            if m == "POST" and p == ["policy", "draft", "approve"]:
                return s.approve_draft(self._actor(), self._body().get("note", ""))
            if m == "GET" and p == ["label-mappings"]:
                return s.label_mappings()
            if m == "POST" and p[:1] == ["label-mappings"] and len(p) == 2:
                b = self._body()
                return s.set_label_mapping(self._actor(), p[1], b.get("level_id"), b.get("note", ""))
            if m == "GET" and p == ["collections"]:
                return s.collections()
            if m == "POST" and p == ["collections"]:
                b = self._body()
                return s.add_local_collection(self._actor(), b.get("name", "Local folder"), b.get("folder", ""),
                                              b.get("steward_id"), b.get("owner_id"))
            if m == "GET" and p[:1] == ["collections"] and p[2:] == ["preview"]:
                return s.preview_scope(p[1])
            if m == "POST" and p == ["scan"]:
                return s.scan(self._actor(), self._body().get("collection_id"))
            if m == "GET" and p == ["results"]:
                return s.results(int(q["scan_run"]) if q.get("scan_run") else None, q.get("collection"))
            if m == "GET" and p == ["queue"]:
                return s.queue(q)
            if m == "POST" and p[:1] == ["proposals"] and len(p) == 3 and p[2] == "decide":
                b = self._body()
                return s.decide(self._actor(), int(p[1]), b.get("action"), b.get("final_level"), b.get("reason", ""))
            if m == "POST" and p[:1] == ["proposals"] and len(p) == 3 and p[2] == "apply":
                return s.apply(self._actor(), int(p[1]))
            if m == "POST" and p == ["check-changes"]:
                return {"stale": s.refresh_staleness()}
            if m == "GET" and p == ["simulated-labels"]:
                return s.simulated_labels()
            if m == "GET" and p == ["audit"]:
                return {"events": s.audit_events(self._actor(), q), "chain": s.verify_audit_chain()}
            if m == "GET" and p == ["audit", "export"]:
                from .export import export_audit
                return export_audit(s, self._actor(), q.get("format", "json"))
            if m == "POST" and p == ["demo", "simulate-edit"]:
                b = self._body()
                return {"stale": s.simulate_external_edit(self._actor(), b.get("collection_id"), b.get("external_id"))}
            if m == "POST" and p == ["demo", "reset"]:
                s.require(self._actor(), "demo.control")
                app.reset()
                return {"ok": True}
            raise Invalid("unknown_endpoint")

    return H


def serve(db_path, port=8765, engine_config=None, validator=None, spa=None):
    app = App(db_path, engine_config, validator, spa)
    httpd = ThreadingHTTPServer(("127.0.0.1", port), make_handler(app))
    print(f"GreenTrust Classification Companion — local simulation")
    print(f"  Open http://127.0.0.1:{port}  (bound to loopback only; no outbound connections)")
    print(f"  Inference: {app.svc.engine.describe()['label']}")
    print(f"  Auth: {('Microsoft Entra ID sign-in (browser, PKCE) + bearer tokens' if spa else 'Microsoft Entra ID bearer tokens (API only)') if validator else 'DEMO identities (not authentication)'}")
    print(f"  Data: {db_path}    Stop with Ctrl+C")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("Stopped.")
