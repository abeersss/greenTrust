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


class Connector:
    kind = "abstract"

    def list_items(self) -> list:
        """[{external_id, name, path, size}] for every item in the configured scope."""
        raise NotImplementedError

    def read_content(self, external_id: str) -> bytes:
        raise NotImplementedError

    def get_existing_label(self, external_id: str):
        """Org level id of the label already on the item, or None."""
        raise NotImplementedError

    def item_version(self, external_id: str) -> dict:
        """{version, content_hash} — changes whenever the item content changes."""
        raise NotImplementedError

    def apply_label(self, *_a, **_kw):
        raise ReadOnlyViolation("Connectors are read-only in this build; label application is simulated in the app's own state.")


def _sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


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

    def get_existing_label(self, external_id):
        side = os.path.join(self.folder, self.SIDECAR)
        if not os.path.exists(side):
            return None
        with open(side, encoding="utf-8") as f:
            return json.load(f).get(external_id)

    def item_version(self, external_id):
        data = self.read_content(external_id)
        st = os.stat(self._path(external_id))
        return {"version": f"mtime:{int(st.st_mtime)}", "content_hash": _sha(data)}


class MockGraphConnector(Connector):
    """Mimics one SharePoint document library as Microsoft Graph describes it.

    The manifest holds driveItem-like JSON and extractSensitivityLabels-like label data; tenant
    label GUIDs are mapped to org levels via `labelMapping`. `state` is a dict persisted by the app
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
        _, v = self._current(external_id)
        with open(os.path.join(self.content_dir, v["file"]), "rb") as f:
            return f.read()

    def extract_sensitivity_labels(self, external_id):
        """Same response shape as Graph `POST /drives/{id}/items/{id}/extractSensitivityLabels`."""
        return self.items[external_id]["sensitivityLabel"]

    def get_existing_label(self, external_id):
        labels = self.extract_sensitivity_labels(external_id)["labels"]
        if not labels:
            return None
        return self.manifest["labelMapping"].get(labels[0]["sensitivityLabelId"], "unmapped:" + labels[0]["sensitivityLabelId"])

    def item_version(self, external_id):
        _, v = self._current(external_id)
        return {"version": v["eTag"], "content_hash": _sha(self.read_content(external_id))}

    def can_simulate_edit(self, external_id):
        it, _ = self._current(external_id)
        return self.state.get(external_id, 0) < len(it["versions"]) - 1

    def simulate_external_edit(self, external_id):
        """Advance the mock service to the item's next version (demo of 'file changed after approval')."""
        if not self.can_simulate_edit(external_id):
            raise ValueError("No later version available for this item")
        self.state[external_id] = self.state.get(external_id, 0) + 1
        return self.state
