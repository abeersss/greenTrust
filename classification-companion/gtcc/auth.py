"""Backend authentication for the web API.

Two modes:
  demo  (default) — fictional identity chosen in the UI, sent as X-Demo-User. Not authentication.
  entra           — every API call must carry `Authorization: Bearer <access token>` issued by
                    Microsoft Entra ID for this app's API (audience = the app's client id or its
                    Application ID URI). The backend validates the RS256 signature against the
                    tenant's published signing keys (JWKS), issuer, audience, tenant, expiry and
                    not-before, then requires an app role in the `roles` claim. Authorization
                    (role + collection scope) is still enforced server-side by `service.py`.

App roles expected in the app registration (Microsoft Learn: "Add app roles and get them from a
token"): GTCC.Admin, GTCC.Champion, GTCC.Steward, GTCC.Owner, GTCC.Auditor. A user must also be
provisioned as a `person` row with `entra_oid` = their object id; collection scopes come from
that row. A valid token without one of these roles is refused (403).

Requires the `cryptography` package for RS256 in entra mode (`pip install cryptography`).
"""
import base64
import json
import time
import urllib.request

LOGIN_AUTHORITY = "https://login.microsoftonline.com"
LOOPBACK = ("http://127.0.0.1:", "http://localhost:", "http://[::1]:")

ROLE_CLAIMS = {"GTCC.Admin": "admin", "GTCC.Champion": "champion", "GTCC.Steward": "steward",
               "GTCC.Owner": "owner", "GTCC.Auditor": "auditor"}


class AuthError(Exception):
    def __init__(self, code, status=401):
        super().__init__(code)
        self.code, self.status = code, status


def _b64(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


class EntraValidator:
    def __init__(self, tenant_id, audiences, jwks_url=None, fetch=None, leeway=120, now=time.time):
        self.tenant_id = tenant_id
        self.audiences = set(audiences)
        self.issuers = {f"https://login.microsoftonline.com/{tenant_id}/v2.0", f"https://sts.windows.net/{tenant_id}/"}
        self.jwks_url = jwks_url or f"https://login.microsoftonline.com/{tenant_id}/discovery/v2.0/keys"
        self._fetch = fetch or (lambda url: json.loads(urllib.request.urlopen(url, timeout=15).read()))
        self.leeway, self.now = leeway, now
        self._keys, self._keys_at = {}, 0

    def _key(self, kid):
        if kid not in self._keys or time.time() - self._keys_at > 24 * 3600:
            self._keys = {k["kid"]: k for k in self._fetch(self.jwks_url).get("keys", [])}
            self._keys_at = time.time()
        if kid not in self._keys:
            raise AuthError("unknown_signing_key")
        return self._keys[kid]

    def validate(self, token):
        from cryptography.hazmat.primitives import hashes
        from cryptography.hazmat.primitives.asymmetric import padding, rsa
        from cryptography.exceptions import InvalidSignature
        try:
            h64, p64, s64 = token.split(".")
            header, claims = json.loads(_b64(h64)), json.loads(_b64(p64))
        except ValueError:
            raise AuthError("malformed_token")
        if header.get("alg") != "RS256":
            raise AuthError("unsupported_alg")
        jwk = self._key(header.get("kid"))
        pub = rsa.RSAPublicNumbers(int.from_bytes(_b64(jwk["e"]), "big"), int.from_bytes(_b64(jwk["n"]), "big")).public_key()
        try:
            pub.verify(_b64(s64), f"{h64}.{p64}".encode(), padding.PKCS1v15(), hashes.SHA256())
        except InvalidSignature:
            raise AuthError("bad_signature")
        t = self.now()
        if claims.get("iss") not in self.issuers:
            raise AuthError("bad_issuer")
        if claims.get("tid") != self.tenant_id:
            raise AuthError("bad_tenant")
        if claims.get("aud") not in self.audiences:
            raise AuthError("bad_audience")
        if t > claims.get("exp", 0) + self.leeway:
            raise AuthError("token_expired")
        if t + self.leeway < claims.get("nbf", 0):
            raise AuthError("token_not_yet_valid")
        return claims


def role_from_claims(claims):
    roles = [ROLE_CLAIMS[r] for r in claims.get("roles", []) if r in ROLE_CLAIMS]
    if not roles:
        raise AuthError("no_app_role", 403)
    if len(set(roles)) > 1:
        raise AuthError("multiple_app_roles", 403)  # one role per identity keeps separation of duties explicit
    return roles[0]


def spa_config(tenant_id, client_id, scope, authority=None):
    """Public sign-in settings for the browser (authorization code flow with PKCE, no client secret).
    `authority` may only be overridden with a loopback URL (local tests with a simulated identity provider)."""
    if not (tenant_id and client_id and scope):
        raise ValueError("spa sign-in needs tenant_id, client_id and scope")
    if authority and not authority.startswith(LOOPBACK):
        raise ValueError("authority override must be loopback")
    base = (authority or LOGIN_AUTHORITY).rstrip("/")
    return {"mode": "entra", "authority": f"{base}/{tenant_id}", "client_id": client_id,
            "scopes": ["openid", "profile", scope]}
