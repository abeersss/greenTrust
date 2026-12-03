"""Customer demo on fictional data: the real app UI scanning a SIMULATED SharePoint library.

    python tools/demo_rehearsal.py            # then open http://127.0.0.1:8765
    python tools/demo_rehearsal.py --port 9000

What is real: the app, its policy engine, label mapping, review rules, roles and hash-chained audit log.
What is simulated: SharePoint Online and Purview. tests/fake_graph.py answers on 127.0.0.1 with the
documented Microsoft Graph v1.0 shapes. Nothing leaves this machine, and no Microsoft service is called.

The library holds fictional files: /labeled.docx, /Finance/2026/nested.docx, /unlabeled.docx,
/protected-dke.xlsx (label extraction returns 423 fileDoubleKeyEncrypted), /downgrade-check.docx
(labelled Board Restricted, content reads Confidential) and an /HR-restricted folder the app may not open.

While it runs, type `c` and Enter in this terminal to change ONLY the label of /labeled.docx to a new
"Internal" label GUID (a label-only change, as a user would make in SharePoint). Type `q` to stop.
Each start resets the demo database (data/demo_rehearsal.sqlite3). Use a restart, not the in-app reset
button, which would remove the simulated SharePoint collection.
"""
import argparse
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


def prepare(db, fake_graph):
    """Fresh fictional DB, approved sample policy, simulated SharePoint library registered for Sara/Noura."""
    from tests.fake_graph import TENANT
    os.environ[SECRET_ENV] = "simulated-not-a-secret"
    s = seed.reset(db)
    seed.resolve_and_approve_sample_policy(s)
    cfg = {"tenant_id": TENANT, "client_id": "demo-simulated-app", "site_id": REHEARSAL_SITE, "drive_id": REHEARSAL_DRIVE,
           "credential": {"type": "secret_env", "env": SECRET_ENV},
           "graph_base": fake_graph.base + "/v1.0", "authority": fake_graph.base}
    col = s.add_graph_collection(s.person("u-admin"), COLLECTION_NAME, cfg, steward_id="u-steward-sara", owner_id="u-owner-noura")
    s.db.close()
    return col["id"]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--db", default=os.path.join(ROOT, "data", "demo_rehearsal.sqlite3"))
    ap.add_argument("--no-console", action="store_true", help="do not read commands from stdin (for automated checks)")
    a = ap.parse_args(argv)
    fg, _expect, lab = rehearsal_graph()
    fg.start()
    os.makedirs(os.path.dirname(a.db), exist_ok=True)
    cid = prepare(a.db, fg)
    httpd = ThreadingHTTPServer(("127.0.0.1", a.port), make_handler(App(a.db)))
    print("GreenTrust demo rehearsal: FICTIONAL data, SIMULATED SharePoint/Purview (no Microsoft service is called)")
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
