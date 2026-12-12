"""Customer demo on fictional data: the real app UI scanning a SIMULATED SharePoint library.

    python tools/demo_rehearsal.py --reset    # first run, or to start the demo over: fresh fictional data
    python tools/demo_rehearsal.py            # normal launch: keeps your reviews and audit log; open http://127.0.0.1:8765
    python tools/demo_rehearsal.py --port 9000

What is real: the app, its policy engine, label mapping, review rules, roles and hash-chained audit log.
What is simulated: SharePoint Online and Purview. tests/fake_graph.py answers on 127.0.0.1 with the
documented Microsoft Graph v1.0 shapes. Nothing leaves this machine, and no Microsoft service is called.

The library holds fictional files: /labeled.docx, /Finance/2026/nested.docx, /unlabeled.docx,
/protected-dke.xlsx (label extraction returns 423 fileDoubleKeyEncrypted), /downgrade-check.docx
(labelled Board Restricted, content reads Confidential) and an /HR-restricted folder the app may not open.

While it runs, type `c` and Enter in this terminal to change ONLY the label of /labeled.docx to a new
"Internal" label GUID (a label-only change, as a user would make in SharePoint). Type `q` to stop.
Data lives in data/demo_rehearsal.sqlite3. A normal launch keeps it (and creates it if it is missing).
Only --reset deletes it and reseeds the fictional data. The label change made with `c` lives in the simulated
SharePoint only, so it is undone when the launcher stops; "Check for changes" after a restart then sees it.
"""
import argparse
import json
import os
import sys
import threading
from http.server import ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "tools"))

from gtcc import seed  # noqa: E402
from gtcc.server import App, make_handler  # noqa: E402
from pilot_scan import REHEARSAL_DRIVE, REHEARSAL_LABELS, REHEARSAL_SITE, rehearsal_graph  # noqa: E402

COLLECTION_NAME = "SharePoint (simulated) · PilotDocs"
SECRET_ENV = "GTCC_DEMO_FAKE_SECRET"  # placeholder for the simulated token endpoint; not a credential


def _graph_cfg(fake_graph):
    from tests.fake_graph import TENANT
    return {"tenant_id": TENANT, "client_id": "demo-simulated-app", "site_id": REHEARSAL_SITE, "drive_id": REHEARSAL_DRIVE,
           "credential": {"type": "secret_env", "env": SECRET_ENV},
           "graph_base": fake_graph.base + "/v1.0", "authority": fake_graph.base}


def prepare(db, fake_graph):
    """Fresh fictional DB, approved sample policy, simulated SharePoint library registered for Sara/Noura."""
    os.environ[SECRET_ENV] = "simulated-not-a-secret"
    s = seed.reset(db)
    seed.resolve_and_approve_sample_policy(s)
    cfg = _graph_cfg(fake_graph)
    col = s.add_graph_collection(s.person("u-admin"), COLLECTION_NAME, cfg, steward_id="u-steward-sara", owner_id="u-owner-noura")
    s.db.close()
    return col["id"]


def reconnect(db, fake_graph):
    """Keep the existing demo data. The simulated SharePoint listens on a new loopback port each launch, so only
    the collection's endpoint is updated. If the collection is gone (in-app reset), it is registered again."""
    from gtcc.service import Service
    os.environ[SECRET_ENV] = "simulated-not-a-secret"
    s = Service(db, seed.BASE_DIR)
    cfg = _graph_cfg(fake_graph)
    row = s.db.execute("SELECT id, config FROM collection WHERE connector_kind='graph' AND name=?", (COLLECTION_NAME,)).fetchone()
    if row is None:
        cid = s.add_graph_collection(s.person("u-admin"), COLLECTION_NAME, cfg, steward_id="u-steward-sara", owner_id="u-owner-noura")["id"]
    else:
        cid = row[0]
        old = json.loads(row[1])
        old.update({"graph_base": cfg["graph_base"], "authority": cfg["authority"]})
        with s.lock:
            s.db.execute("UPDATE collection SET config=? WHERE id=?", (json.dumps(old), cid))
        s._graph_cache.pop(cid, None)
    s.db.close()
    return cid


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--db", default=os.path.join(ROOT, "data", "demo_rehearsal.sqlite3"))
    ap.add_argument("--reset", action="store_true", help="delete the demo database and start again with fresh fictional data")
    ap.add_argument("--no-console", action="store_true", help="do not read commands from stdin (for automated checks)")
    a = ap.parse_args(argv)
    try:
        httpd = ThreadingHTTPServer(("127.0.0.1", a.port), None)
    except OSError:
        print(f"Port {a.port} is already in use. Is the demo already running? Stop it, or use --port 9000.")
        return 2
    fg, _expect, lab = rehearsal_graph()
    fg.start()
    os.makedirs(os.path.dirname(a.db), exist_ok=True)
    fresh = a.reset or not os.path.exists(a.db)
    cid = prepare(a.db, fg) if fresh else reconnect(a.db, fg)
    httpd.RequestHandlerClass = make_handler(App(a.db))
    print("GreenTrust demo rehearsal: FICTIONAL data, SIMULATED SharePoint/Purview (no Microsoft service is called)")
    print(f"  Data: {a.db} ({'fresh fictional data' if fresh else 'existing data kept; use --reset to start over'})")
    print(f"  Open http://127.0.0.1:{a.port}   collection: {COLLECTION_NAME} ({cid})")
    print("  Type c + Enter: change only the label of /labeled.docx to 'Internal'.  q + Enter: stop.")
    if a.no_console:
        try:
            httpd.serve_forever()
        finally:
            fg.stop()
        return 0
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        for line in sys.stdin:
            cmd = line.strip().lower()
            if cmd == "c":
                fg.change_label(REHEARSAL_DRIVE, "f-lab", lab(REHEARSAL_LABELS["internal"]))
                print("  Simulated SharePoint: label of /labeled.docx changed to 'Internal' (content unchanged).")
            elif cmd == "q":
                break
    except KeyboardInterrupt:
        pass
    httpd.shutdown()
    fg.stop()
    print("Stopped.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
