"""Source connectors. Read-only by design: no connector in this build can write to a source.

Core workflow code depends only on the `Connector` interface. Microsoft-specific behaviour lives in
`MockGraphConnector` (and, later, a real `GraphConnector`) and never leaks into classification,
review or audit logic.
"""
import hashlib
import json
import os


class ReadOnlyViolation(Exception):
    pass


class SourceError(Exception):
    """The source could not serve the item (other than an authorization refusal)."""


class AccessDenied(SourceError):
    def __init__(self, msg="access denied", status=403, code=None, request_id=None):
        super().__init__(msg)
        self.status, self.code, self.request_id = status, code, request_id


# Neutral outcome of reading the label already on an item. Distinct statuses on purpose: only
# "unlabeled" means "the source says there is no label". Everything else must not be read as
# unlabeled (see tests/test_labels.py).
LABEL_STATUSES = ("labeled", "unlabeled", "unsupported", "extraction_failed", "access_denied",
                  "foreign_label_only", "error")


def label_result(status, label_id=None, level_id=None, assignment_method=None, code=None, http_status=None,
                 request_id=None, foreign_labels=0):
    assert status in LABEL_STATUSES, status
    return {"status": status, "label_id": label_id, "level_id": level_id, "assignment_method": assignment_method,
            "code": code, "http_status": http_status, "request_id": request_id, "foreign_labels": foreign_labels}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class Connector:
    kind = "abstract"

    def list_items(self) -> list:
        """[{external_id, name, path, size}] for every item in the configured scope."""
        raise NotImplementedError

    def read_content(self, external_id: str) -> bytes:
        raise NotImplementedError

    def read_label(self, external_id: str) -> dict:
        """`label_result(...)`. Either a source label GUID (`label_id`, mapped to an org level by the
        core's customer-approved mapping table) or an org `level_id` for sources that store levels."""
        raise NotImplementedError

    def item_version(self, external_id: str) -> dict:
        """{version, content_tag?, content_hash} — version changes on any change the source tracks
        (Graph eTag); content_hash changes only when the bytes change."""
        raise NotImplementedError

    def apply_label(self, *_a, **_kw):
        raise ReadOnlyViolation("Connectors are read-only in this build; label application is simulated in the app's own state.")


_sha = sha256


class LocalFolderConnector(Connector):
    """Scans one local folder (non-recursive). Optional `.gtcc-labels.json` simulates existing labels."""

    kind = "local_folder"
    SIDECAR = ".gtcc-labels.json"

    def __init__(self, folder: str):
        self.folder = os.path.abspath(folder)
        if not os.path.isdir(self.folder):
            raise FileNotFoundError(self.folder)

    def _path(self, external_id):
        p = os.path.abspath(os.path.join(self.folder, external_id))
        if os.path.dirname(p) != self.folder:
            raise PermissionError("Item outside the selected folder scope")
        return p

    def list_items(self):
        out = []
        for name in sorted(os.listdir(self.folder)):
            p = os.path.join(self.folder, name)
            if name.startswith(".") or not os.path.isfile(p):
                continue
            out.append({"external_id": name, "name": name, "path": name, "size": os.path.getsize(p)})
        return out

    def read_content(self, external_id):
        with open(self._path(external_id), "rb") as f:
            return f.read()

    def read_label(self, external_id):
        side = os.path.join(self.folder, self.SIDECAR)
        level = None
        if os.path.exists(side):
            with open(side, encoding="utf-8") as f:
                level = json.load(f).get(external_id)
        return label_result("labeled", level_id=level) if level else label_result("unlabeled")

    def item_version(self, external_id):
        data = self.read_content(external_id)
        st = os.stat(self._path(external_id))
        return {"version": f"mtime:{int(st.st_mtime)}", "content_hash": _sha(data)}


class MockGraphConnector(Connector):
    """Mimics one SharePoint document library as Microsoft Graph describes it.

    The manifest holds driveItem-like JSON and extractSensitivityLabels-like label data; tenant
    label GUIDs are returned raw and mapped to org levels by the core's label_mapping table. `state` is a dict persisted by the app
    that stands in for the remote service (current version index per item), so the demo can
    simulate an external edit without modifying any source file on disk.
    """

    kind = "mock_graph"

    def __init__(self, manifest_path: str, content_dir: str, state: dict):
        with open(manifest_path, encoding="utf-8") as f:
            self.manifest = json.load(f)
        self.content_dir = os.path.abspath(content_dir)
        self.state = state
        self.items = {it["id"]: it for it in self.manifest["items"]}

    def _current(self, external_id):
        it = self.items[external_id]
        idx = min(self.state.get(external_id, 0), len(it["versions"]) - 1)
        return it, it["versions"][idx]

    def list_items(self):
        out = []
        for it in self.manifest["items"]:
            _, v = self._current(it["id"])
            p = os.path.join(self.content_dir, v["file"])
            out.append({"external_id": it["id"], "name": it["name"],
                        "path": it["parentReference"]["path"].split("root:")[-1] + "/" + it["name"],
                        "size": os.path.getsize(p)})
        return out

    def read_content(self, external_id):
        it, v = self._current(external_id)
        if v.get("contentAccess") == 403 or it.get("contentAccess") == 403:
            raise AccessDenied("HTTP 403 accessDenied", status=403, code="accessDenied", request_id="mock")
        with open(os.path.join(self.content_dir, v["file"]), "rb") as f:
            return f.read()

    def extract_sensitivity_labels(self, external_id):
        """Simulated HTTP result of Graph `POST /drives/{d}/items/{id}/extractSensitivityLabels`:
        (status, body) with the documented v1.0 body shape {"value": {"labels": [...]}} or an error."""
        it, v = self._current(external_id)
        spec = v.get("extractSensitivityLabels", it.get("extractSensitivityLabels", {"status": 200, "body": {"value": {"labels": []}}}))
        return spec["status"], spec.get("body", {})

    def read_label(self, external_id):
        from .graph import EXTRACTION_ERROR_CODES, parse_extract_response
        it, v = self._current(external_id)
        if v.get("contentAccess") == 403 or it.get("contentAccess") == 403:
            return label_result("access_denied", code="accessDenied", http_status=403, request_id="mock")
        if it.get("labelSupport") == "unsupported":
            return label_result("unsupported", code="file_type_not_labelable")
        status, body = self.extract_sensitivity_labels(external_id)
        if status in (401, 403):
            return label_result("access_denied", code=body.get("error", {}).get("code"), http_status=status, request_id="mock")
        if status != 200:
            code = body.get("error", {}).get("code", str(status))
            return label_result("extraction_failed" if status == 423 or code in EXTRACTION_ERROR_CODES else "error",
                                code=code, http_status=status, request_id="mock")
        return parse_extract_response(body, self.manifest.get("tenantId"), request_id="mock")

    def item_version(self, external_id):
        _, v = self._current(external_id)
        try:
            h = _sha(self.read_content(external_id))
        except AccessDenied:
            h = None  # metadata visible, content refused (item with unique permissions)
        return {"version": v["eTag"], "content_tag": v.get("cTag"), "content_hash": h}

    def can_simulate_edit(self, external_id):
        it, _ = self._current(external_id)
        return self.state.get(external_id, 0) < len(it["versions"]) - 1

    def simulate_external_edit(self, external_id):
        """Advance the mock service to the item's next version (demo of 'file changed after approval')."""
        if not self.can_simulate_edit(external_id):
            raise ValueError("No later version available for this item")
        self.state[external_id] = self.state.get(external_id, 0) + 1
        return self.state
