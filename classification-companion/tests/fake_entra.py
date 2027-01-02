"""SIMULATED Microsoft identity platform (v2.0 endpoints) on 127.0.0.1 for browser sign-in tests.
Not Microsoft. Implements just enough of the authorization code flow with PKCE (S256) for an SPA:
/authorize (302 back with code+state), /token (verifies client_id, redirect_uri and code_verifier;
CORS like Entra for SPA redirect URIs), /discovery/v2.0/keys (JWKS), /logout. Issued access tokens
are RS256-signed with a locally generated key and carry the claims Entra would (iss, tid, aud, oid,
roles, scp, name). The test chooses the signed-in user via /_test/next_user."""
import base64
import hashlib
import json
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlencode, urlparse

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa


def b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


class Issuer:
    def __init__(self, tenant, kid="k1"):
        self.tenant, self.kid = tenant, kid
        self.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    def jwks(self):
        n = self.key.public_key().public_numbers()
        return {"keys": [{"kty": "RSA", "use": "sig", "kid": self.kid, "n": b64(n.n.to_bytes(256, "big")), "e": b64(n.e.to_bytes(3, "big"))}]}

    def token(self, **claims):
        now = int(time.time())
        body = {"iss": f"https://login.microsoftonline.com/{self.tenant}/v2.0", "tid": self.tenant, "iat": now, "nbf": now, "exp": now + 3600,
                "ver": "2.0", **claims}
        h = b64(json.dumps({"alg": "RS256", "kid": self.kid, "typ": "JWT"}).encode())
        p = b64(json.dumps(body).encode())
        return f"{h}.{p}.{b64(self.key.sign(f'{h}.{p}'.encode(), padding.PKCS1v15(), hashes.SHA256()))}"


class FakeEntra:
    def __init__(self, tenant, spa_client_id, api_audience, redirect_uris):
        self.tenant, self.client_id, self.aud, self.redirect_uris = tenant, spa_client_id, api_audience, set(redirect_uris)
        self.issuer = Issuer(tenant)
        self.codes = {}
        self.next_user = None
        self.log = []  # (endpoint, outcome)

    def start(self):
        fe = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def _send(self, code, body=None, headers=None):
                data = json.dumps(body or {}).encode()
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                origin = self.headers.get("Origin")
                if origin:
                    self.send_header("Access-Control-Allow-Origin", origin)
                for k, v in (headers or {}).items():
                    self.send_header(k, v)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_GET(self):
                u = urlparse(self.path)
                q = {k: v[0] for k, v in parse_qs(u.query).items()}
                if u.path == "/_test/next_user":
                    fe.next_user = json.loads(q["user"])
                    return self._send(200, {"ok": True})
                if u.path == f"/{fe.tenant}/discovery/v2.0/keys":
                    return self._send(200, fe.issuer.jwks())
                if u.path == f"/{fe.tenant}/oauth2/v2.0/logout":
                    fe.log.append(("logout", "ok"))
                    return self._send(302, headers={"Location": q.get("post_logout_redirect_uri", "/")})
                if u.path == f"/{fe.tenant}/oauth2/v2.0/authorize":
                    if q.get("client_id") != fe.client_id or q.get("redirect_uri") not in fe.redirect_uris:
                        fe.log.append(("authorize", "rejected_client_or_redirect"))
                        return self._send(400, {"error": "invalid_request"})
                    if q.get("code_challenge_method") != "S256" or not q.get("code_challenge") or q.get("response_type") != "code":
                        fe.log.append(("authorize", "rejected_pkce"))
                        return self._send(400, {"error": "invalid_request"})
                    code = secrets.token_urlsafe(24)
                    fe.codes[code] = {"challenge": q["code_challenge"], "redirect_uri": q["redirect_uri"], "user": fe.next_user, "scope": q.get("scope", "")}
                    fe.log.append(("authorize", "code_issued"))
                    return self._send(302, headers={"Location": q["redirect_uri"] + "?" + urlencode({"code": code, "state": q.get("state", "")})})
                return self._send(404, {"error": "not_found"})

            def do_POST(self):
                u = urlparse(self.path)
                n = int(self.headers.get("Content-Length") or 0)
                f = {k: v[0] for k, v in parse_qs(self.rfile.read(n).decode()).items()}
                if u.path != f"/{fe.tenant}/oauth2/v2.0/token":
                    return self._send(404, {"error": "not_found"})
                c = fe.codes.pop(f.get("code", ""), None)  # single use
                verifier_ok = c and b64(hashlib.sha256(f.get("code_verifier", "").encode()).digest()) == c["challenge"]
                if not c or f.get("client_id") != fe.client_id or f.get("redirect_uri") != c["redirect_uri"] or not verifier_ok:
                    fe.log.append(("token", "rejected"))
                    return self._send(400, {"error": "invalid_grant"})
                user = c["user"] or {}
                access = fe.issuer.token(aud=fe.aud, azp=fe.client_id, scp="access_as_user", oid=user.get("oid"), name=user.get("name"),
                                         roles=user.get("roles", []))
                fe.log.append(("token", "issued"))
                return self._send(200, {"token_type": "Bearer", "access_token": access, "expires_in": 3600, "scope": c["scope"]})

        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), H)
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        return self

    def stop(self):
        self.httpd.shutdown()
