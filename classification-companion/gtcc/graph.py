"""Read-only Microsoft Graph connector for ONE SharePoint document library (pilot scope).

Microsoft-specific behaviour lives only here. The core workflow sees the neutral `Connector`
interface plus a neutral label result (see `connectors.label_result`).

Graph v1.0 calls made (and nothing else):
  GET  /sites/{site-id}                                          (scope check / probe only)
  GET  /drives/{drive-id}                                        (scope check / probe only)
  GET  /drives/{drive-id}/root/children   (+ @odata.nextLink)     list_items (library root)
  GET  /drives/{drive-id}/items/{folder-id}/children (+ nextLink) list_items (sub-folders, recursive)
  GET  /drives/{drive-id}/items/{item-id}                        item_version (eTag, cTag)
  GET  /drives/{drive-id}/items/{item-id}/content                read_content
  POST /drives/{drive-id}/items/{item-id}/extractSensitivityLabels  read_label

Authentication: OAuth 2.0 client credentials (app-only) against
https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token with scope
https://graph.microsoft.com/.default — certificate (via MSAL, if installed) or client secret
(test tenants only). Permissions are whatever the tenant admin consented; this code never
requests a scope itself. Intended pilot configuration: Sites.Selected (read grant on one site)
or Lists.SelectedOperations.Selected (read grant on one library). See the implementation guide.

Throttling: 429 and 503 honour Retry-After (seconds or HTTP-date); without it, exponential
backoff. Each call records the Graph `request-id` for evidence. No write endpoint exists here.
"""
import email.utils
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

from .connectors import AccessDenied, Connector, SourceError, label_result, sha256

GRAPH = "https://graph.microsoft.com/v1.0"
LOGIN = "https://login.microsoftonline.com"
USER_AGENT = "ISV|GreenTrust|GTCC/0.2"  # SharePoint throttling guidance: decorate traffic

# Microsoft Learn, "Enable sensitivity labels for files in SharePoint and OneDrive", checked
# 2026-12-03: types for which an uploaded label can be extracted and displayed.
LABEL_EXTENSIONS = {
    ".doc", ".docx", ".docm", ".dot", ".dotx", ".dotm",
    ".xls", ".xlt", ".xla", ".xlc", ".xlm", ".xlw", ".xlsx", ".xltx", ".xlsm", ".xltm", ".xlam", ".xlsb",
    ".ppt", ".pot", ".pps", ".ppa", ".pptx", ".ppsx", ".ppsxm", ".potx", ".ppam", ".pptm", ".potm", ".ppsm",
}
EXTRACTION_ERROR_CODES = {"fileDoubleKeyEncrypted", "fileDecryptionNotSupported", "fileDecryptionDeferred"}


class GraphError(SourceError):
    def __init__(self, status, code, message, request_id=None):
        super().__init__(f"HTTP {status} {code}: {message}")
        self.status, self.code, self.message, self.request_id = status, code, message, request_id


class ClientSecretCredential:
    """Client-credentials token with a shared secret (non-production test tenants only)."""

    def __init__(self, tenant_id, client_id, client_secret, authority=LOGIN, opener=None):
        self.tenant_id, self.client_id, self._secret, self.authority = tenant_id, client_id, client_secret, authority
        self._opener = opener or urllib.request.build_opener()
        self._token, self._exp = None, 0

    def token(self):
        if self._token and time.time() < self._exp - 120:
            return self._token
        body = urllib.parse.urlencode({"client_id": self.client_id, "client_secret": self._secret,
                                       "scope": "https://graph.microsoft.com/.default", "grant_type": "client_credentials"}).encode()
        req = urllib.request.Request(f"{self.authority}/{self.tenant_id}/oauth2/v2.0/token", data=body,
                                     headers={"Content-Type": "application/x-www-form-urlencoded"})
        with self._opener.open(req, timeout=30) as r:
            d = json.loads(r.read())
        self._token, self._exp = d["access_token"], time.time() + int(d.get("expires_in", 3600))
        return self._token


class CertificateCredential:
    """Client-credentials token with a certificate (recommended). Requires `pip install msal`."""

    def __init__(self, tenant_id, client_id, private_key_pem_path, thumbprint, authority=LOGIN):
        import msal  # optional dependency, only for live tenant use
        with open(private_key_pem_path, encoding="utf-8") as f:
            key = f.read()
        self.tenant_id, self.client_id = tenant_id, client_id
        self._app = msal.ConfidentialClientApplication(client_id, authority=f"{authority}/{tenant_id}",
                                                       client_credential={"private_key": key, "thumbprint": thumbprint})

    def token(self):
        r = self._app.acquire_token_for_client(scopes=["https://graph.microsoft.com/.default"])
        if "access_token" not in r:
            raise SourceError(f"token error: {r.get('error')} {r.get('error_description', '')[:200]}")
        return r["access_token"]


class GraphClient:
    def __init__(self, credential, base_url=GRAPH, max_retries=4, sleep=time.sleep, opener=None, max_wait=120):
        self.cred, self.base, self.max_retries, self.sleep, self.max_wait = credential, base_url.rstrip("/"), max_retries, sleep, max_wait
        self.opener = opener or urllib.request.build_opener()
        self.calls = []  # evidence: one entry per HTTP attempt (method, path, status, request-id, retry_after)

    @staticmethod
    def _retry_after(headers, attempt):
        v = headers.get("Retry-After") if headers else None
        if v:
            try:
                return float(v)
            except ValueError:
                try:
                    return max(0.0, email.utils.parsedate_to_datetime(v).timestamp() - time.time())
                except (TypeError, ValueError):
                    pass
        return float(min(2 ** attempt, 60))

    def request(self, method, path, raw=False):
        url = path if path.startswith("http") else self.base + path
        attempt = 0
        while True:
            req = urllib.request.Request(url, method=method, data=b"" if method == "POST" else None, headers={
                "Authorization": "Bearer " + self.cred.token(), "User-Agent": USER_AGENT, "Accept": "application/json"})
            try:
                with self.opener.open(req, timeout=60) as r:
                    rid = r.headers.get("request-id")
                    self.calls.append({"method": method, "path": urllib.parse.urlparse(url).path, "status": r.status, "request_id": rid})
                    body = r.read()
                    return (body, dict(r.headers)) if raw else (json.loads(body) if body else {})
            except urllib.error.HTTPError as e:
                rid = e.headers.get("request-id") if e.headers else None
                entry = {"method": method, "path": urllib.parse.urlparse(url).path, "status": e.code, "request_id": rid}
                self.calls.append(entry)
                if e.code in (429, 503, 504) and attempt < self.max_retries:
                    wait = min(self._retry_after(e.headers, attempt), self.max_wait)
                    entry["retry_after_s"] = wait
                    self.sleep(wait)
                    attempt += 1
                    continue
                try:
                    err = json.loads(e.read() or b"{}").get("error", {})
                except ValueError:
                    err = {}
                exc = AccessDenied if e.code in (401, 403) else GraphError
                if exc is AccessDenied:
                    raise AccessDenied(f"HTTP {e.code} {err.get('code', '')}", status=e.code, code=err.get("code"), request_id=rid)
                raise GraphError(e.code, err.get("code", ""), err.get("message", "")[:200], rid)

    def paged(self, path):
        while path:
            d = self.request("GET", path)
            yield from d.get("value", [])
            path = d.get("@odata.nextLink")


class GraphConnector(Connector):
    """One document library (drive) in one site. Read-only. Walks sub-folders breadth-first
    (max_depth levels, max_items files). A folder the app cannot open is recorded in
    `skipped_folders` (with HTTP status and request-id) and the rest of the scan continues."""

    kind = "graph"

    def __init__(self, client: GraphClient, site_id: str, drive_id: str, tenant_id: str, pdf_labels_enabled=False,
                 recursive=True, max_depth=20, max_items=50000):
        self.g, self.site_id, self.drive_id, self.tenant_id = client, site_id, drive_id, tenant_id
        self.label_ext = set(LABEL_EXTENSIONS) | ({".pdf"} if pdf_labels_enabled else set())
        self.recursive, self.max_depth, self.max_items = recursive, max_depth, max_items
        self._meta = {}
        self.skipped_folders = []

    def _item(self, external_id):
        if external_id not in self._meta:
            self._meta[external_id] = self.g.request("GET", f"/drives/{self.drive_id}/items/{external_id}")
        return self._meta[external_id]

    def list_items(self):
        out, self.skipped_folders = [], []
        queue = [(f"/drives/{self.drive_id}/root/children", "", 0)]
        while queue:
            path, prefix, depth = queue.pop(0)
            try:
                children = list(self.g.paged(path))
            except (AccessDenied, GraphError) as e:
                if depth == 0:
                    raise  # the library root itself is out of reach: the whole scan fails visibly
                self.skipped_folders.append({"path": prefix or "/", "http_status": getattr(e, "status", None),
                                             "code": getattr(e, "code", None), "request_id": getattr(e, "request_id", None)})
                continue
            for it in children:
                if "folder" in it:
                    if self.recursive and depth < self.max_depth:
                        queue.append((f"/drives/{self.drive_id}/items/{it['id']}/children", f"{prefix}/{it['name']}", depth + 1))
                    elif self.recursive:
                        self.skipped_folders.append({"path": f"{prefix}/{it['name']}", "code": "max_depth_reached"})
                    continue
                if "file" not in it:
                    continue  # OneNote packages, remote items etc. are not scanned
                if len(out) >= self.max_items:
                    self.skipped_folders.append({"path": prefix or "/", "code": "max_items_reached"})
                    return out
                self._meta[it["id"]] = it
                out.append({"external_id": it["id"], "name": it["name"], "path": f"{prefix}/{it['name']}", "size": it.get("size", 0)})
        return out

    def read_content(self, external_id):
        body, _ = self.g.request("GET", f"/drives/{self.drive_id}/items/{external_id}/content", raw=True)
        return body

    def read_label(self, external_id):
        try:
            name = self._item(external_id)["name"]
        except AccessDenied as e:
            return label_result("access_denied", code=e.code, http_status=e.status, request_id=e.request_id)
        except GraphError as e:
            return label_result("error", code=e.code or str(e.status), http_status=e.status, request_id=e.request_id)
        ext = ("." + name.rsplit(".", 1)[-1].lower()) if "." in name else ""
        if ext not in self.label_ext:
            return label_result("unsupported", code="file_type_not_labelable")
        try:
            d = self.g.request("POST", f"/drives/{self.drive_id}/items/{external_id}/extractSensitivityLabels")
        except AccessDenied as e:
            return label_result("access_denied", code=e.code, http_status=e.status, request_id=e.request_id)
        except GraphError as e:
            status = "extraction_failed" if e.status == 423 or e.code in EXTRACTION_ERROR_CODES else "error"
            return label_result(status, code=e.code or str(e.status), http_status=e.status, request_id=e.request_id)
        rid = self.g.calls[-1].get("request_id") if self.g.calls else None
        return parse_extract_response(d, self.tenant_id, request_id=rid)

    def item_version(self, external_id):
        self._meta.pop(external_id, None)  # always re-read: staleness checks need fresh tags
        it = self._item(external_id)
        try:
            h = sha256(self.read_content(external_id))
        except AccessDenied:
            h = None
        return {"version": it.get("eTag"), "content_tag": it.get("cTag"), "content_hash": h}


def parse_extract_response(d, tenant_id, request_id=None):
    """Graph v1.0 returns {"value": {"labels": [...]}} (documented example, checked 2026-12-03).
    Labels from other tenants are ignored; more than one label for our tenant is an error."""
    payload = d.get("value", d)
    labels = payload.get("labels", []) if isinstance(payload, dict) else []
    ours = [l for l in labels if not tenant_id or l.get("tenantId") in (None, tenant_id)]
    if not ours:
        if labels:  # labelled by another tenant only: not the same as "no label"
            return label_result("foreign_label_only", code="label_from_other_tenant", request_id=request_id, foreign_labels=len(labels))
        return label_result("unlabeled", request_id=request_id)
    if len(ours) > 1:
        return label_result("error", code="multiple_labels_for_tenant", request_id=request_id)
    l0 = ours[0]
    return label_result("labeled", label_id=l0.get("sensitivityLabelId"), assignment_method=l0.get("assignmentMethod"),
                        request_id=request_id, foreign_labels=len(labels) - 1)


LOOPBACK_PREFIXES = ("http://127.0.0.1:", "http://localhost:", "http://[::1]:")
SECRET_KEYS = {"client_secret", "secret", "password", "private_key", "certificate"}


def validate_collection_config(cfg):
    """Config for a `graph` collection: identifiers only. Secrets are never stored in the database."""
    missing = [k for k in ("tenant_id", "client_id", "site_id", "drive_id") if not cfg.get(k)]
    if missing:
        raise ValueError("missing:" + ",".join(missing))
    if SECRET_KEYS & set(cfg) or SECRET_KEYS & set(cfg.get("credential", {})):
        raise ValueError("secrets_not_allowed_in_config")
    for k in ("graph_base", "authority"):  # test-only overrides, loopback only
        if cfg.get(k) and not cfg[k].startswith(LOOPBACK_PREFIXES):
            raise ValueError(f"{k}_must_be_loopback")
    cred = cfg.get("credential", {"type": "secret_env"})
    if cred.get("type") not in ("secret_env", "certificate"):
        raise ValueError("unknown_credential_type")
    return cfg


def build_connector(cfg, env=None, sleep=time.sleep):
    """Create a read-only GraphConnector from a validated collection config.
    credential.type = "secret_env" (secret read from env var, default GTCC_CLIENT_SECRET; test tenants only)
                    | "certificate" (key_path + thumbprint; recommended)."""
    validate_collection_config(cfg)
    env = os.environ if env is None else env
    cred_cfg = cfg.get("credential", {"type": "secret_env"})
    authority = cfg.get("authority") or LOGIN
    if cred_cfg["type"] == "certificate":
        cred = CertificateCredential(cfg["tenant_id"], cfg["client_id"], cred_cfg["key_path"], cred_cfg["thumbprint"], authority)
    else:
        name = cred_cfg.get("env", "GTCC_CLIENT_SECRET")
        if not env.get(name):
            raise SourceError(f"credential_env_missing:{name}")
        cred = ClientSecretCredential(cfg["tenant_id"], cfg["client_id"], env[name], authority)
    client = GraphClient(cred, base_url=cfg.get("graph_base") or GRAPH, sleep=sleep)
    return GraphConnector(client, cfg["site_id"], cfg["drive_id"], cfg["tenant_id"], cfg.get("pdf_labels_enabled", False),
                          recursive=cfg.get("recursive", True), max_depth=int(cfg.get("max_depth", 20)))
