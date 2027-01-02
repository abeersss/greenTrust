"""Platform-level pilot run: scan ONE SharePoint library through the app and record what the platform
shows (label outcome, mapped level, flags, audit trail). Run it only after tools/tenant_probe.py has
passed for the same app permissions. Fictional files only. Read-only: nothing is written to SharePoint.

    # phase 1: scan, compare with expectations, record a test-steward decision on the label-change file
    export GTCC_CLIENT_SECRET=...      # test tenant only (or credential.type=certificate in the config)
    python tools/pilot_scan.py baseline --db data/pilot.sqlite3 --collection-config pilot_collection.json \
        --expect pilot_expect.json --out evidence/<date>/pilot_<grant>_baseline.json
    # now change ONLY the sensitivity label of the `label_change` file in SharePoint (no content edit)
    python tools/pilot_scan.py recheck --db data/pilot.sqlite3 --expect pilot_expect.json \
        --out evidence/<date>/pilot_<grant>_recheck.json

    # rehearsal against the SIMULATED Graph (tests/fake_graph.py); proves the tool, not the tenant
    python tools/pilot_scan.py self-test --out evidence/<date>/pilot_selftest.json

pilot_collection.json — identifiers only: {"tenant_id","client_id","site_id","drive_id","credential":{"type":"secret_env"}}
pilot_expect.json — keyed by library path (as the app shows it, e.g. "/Finance/2026/budget.docx"):
    {"items": {"/labeled.docx": {"label_status": "labeled", "label_id": "<guid>", "level": "confidential"},
               "/Finance/2026/nested.docx": {"label_status": "labeled", "label_id": "<guid>", "level": "confidential"},
               "/unlabeled.docx": {"label_status": "unlabeled"},
               "/protected-dke.docx": {"label_status": "extraction_failed", "flags_include": ["label_unavailable"]}},
     "label_change": {"path": "/labeled.docx", "new_label_id": "<guid>", "new_level": "internal"},
     "label_mapping": {"<guid>": "confidential", "<guid2>": "internal"}}
"""
import argparse
import datetime
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from gtcc import seed  # noqa: E402
from gtcc.service import Invalid, Service  # noqa: E402

TEST_STEWARD = "u-steward-sara"   # fictional test identity; the decision is labelled as a pilot test decision
TEST_CHAMPION = "u-champion"
TEST_ADMIN = "u-admin"


def _now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")


def open_service(db, fresh):
    if fresh or not os.path.exists(db):
        s = seed.reset(db)
    else:
        s = Service(db, seed.BASE_DIR)
    if not s.current_policy():
        seed.resolve_and_approve_sample_policy(s)
    return s


def ensure_mapping(s, mapping):
    admin = s.person(TEST_ADMIN)
    existing = {m["label_guid"]: m for m in s.label_mappings()}
    for guid, level in (mapping or {}).items():
        if existing.get(guid, {}).get("level_id") != level or existing.get(guid, {}).get("status") != "mapped":
            s.set_label_mapping(admin, guid, level, "pilot: customer-approved mapping for test labels")


def row_for(p):
    av = p["asset_version"]
    detail = av.get("label_detail") or {}
    if isinstance(detail, str):
        detail = json.loads(detail or "{}")
    return {"proposal": p["id"], "path": p["asset"]["path"], "label_status": av.get("label_status"), "label_id": av.get("label_guid"),
            "existing_level": av.get("existing_label"), "proposed_level": p["proposed_level"], "flags": p["flags"],
            "status": p["status"], "etag": av.get("version"), "ctag": av.get("content_tag"),
            "graph_request_id": detail.get("request_id"), "http_status": detail.get("http_status"), "code": detail.get("code")}


def judge(row, exp):
    problems = []
    for k in ("label_status", "label_id"):
        if k in exp and row[k] != exp[k]:
            problems.append(f"{k}: expected {exp[k]!r}, got {row[k]!r}")
    if "level" in exp and row["existing_level"] != exp["level"]:
        problems.append(f"mapped level: expected {exp['level']!r}, got {row['existing_level']!r}")
    for f in exp.get("flags_include", []):
        if f not in row["flags"]:
            problems.append(f"flag {f!r} missing")
    if exp.get("label_status") and exp["label_status"] != "unlabeled" and row["label_status"] == "unlabeled":
        problems.append("SAFETY: reported as unlabeled")
    return "pass" if not problems else "fail", problems


def audit_trail(s, asset_id):
    ev = s.audit_events(s.person("u-auditor"), {"asset_id": asset_id})
    return [{"id": e["id"], "event_type": e["event_type"], "actor": e["actor_id"], "at": e["ts"],
             "existing_label": (e.get("details") or {}).get("existing_label"), "label_guid": (e.get("details") or {}).get("label_guid"),
             "final_label": e.get("final_label"), "outcome": e.get("outcome"), "reasons": (e.get("details") or {}).get("reasons")} for e in reversed(ev)]


def baseline(s, cfg, expect, provenance):
    admin = s.person(TEST_ADMIN)
    cid = next((c["id"] for c in s.collections() if c["connector_kind"] == "graph" and c["config"].get("drive_id") == cfg["drive_id"]), None)
    if not cid:
        cid = s.add_graph_collection(admin, "Pilot library", cfg, TEST_STEWARD, "u-owner-noura")["id"]
    ensure_mapping(s, expect.get("label_mapping"))
    r = s.scan(s.person(TEST_CHAMPION), cid)
    rows = {p["asset"]["path"]: row_for(p) for p in s.results(r["scan_run_id"])["proposals"]}
    out = {"phase": "baseline", "provenance": provenance, "run_at": _now(), "collection": cid, "scan": r, "items": [], "label_mappings": s.label_mappings()}
    for path, exp in expect["items"].items():
        row = rows.get(path) or {"path": path, "missing": True, "label_status": None, "label_id": None, "existing_level": None, "flags": []}
        row["expected"] = exp
        row["outcome"], row["problems"] = judge(row, exp) if not row.get("missing") else ("fail", ["not found in scan"])
        out["items"].append(row)
    out["unexpected_items"] = sorted(set(rows) - set(expect["items"]))
    # Record a decision (pilot test identity) on the label-change file so the recheck can show invalidation.
    lc = expect.get("label_change")
    if lc and lc["path"] in rows:
        pid = rows[lc["path"]]["proposal"]
        p = next(x for x in s.queue() if x["id"] == pid)
        reason = "Pilot test decision (fictional file): existing label confirmed for staleness check."
        level = p["proposed_level"] or p["asset_version"]["existing_label"]
        try:
            s.decide(s.person(TEST_STEWARD), pid, "confirm" if p["proposed_level"] else "change", level, reason)
        except Invalid:
            s.decide(s.person(TEST_STEWARD), pid, "change", level, reason)
        out["label_change_decision"] = {"proposal": pid, "decided_level": level, "by": TEST_STEWARD}
    # Downgrade protection: any proposal that would lower an existing label must still need a human reason.
    out["downgrade_guard"] = []
    for row in out["items"]:
        if "would_downgrade" in row.get("flags", []):
            try:
                s.decide(s.person(TEST_STEWARD), row["proposal"], "confirm")
                out["downgrade_guard"].append({"path": row["path"], "result": "FAIL: confirmed without a reason"})
            except Invalid as e:
                out["downgrade_guard"].append({"path": row["path"], "result": f"pass: refused without reason ({e})"})
    out["summary"] = {"items_pass": sum(i["outcome"] == "pass" for i in out["items"]), "items_total": len(out["items"]),
                      "skipped_folders": r.get("skipped_folders", []),
                      "audit_ok": s.verify_audit_chain()}
    return out


def recheck(s, expect, provenance):
    lc = expect["label_change"]
    changed = s.refresh_staleness()
    target = next((p for p in s.queue({"status": "stale"}) if p["asset"]["path"] == lc["path"]), None) or \
        next((p for p in s.results()["proposals"] if p["asset"]["path"] == lc["path"]), None)
    out = {"phase": "recheck", "provenance": provenance, "run_at": _now(), "stale_changes": changed}
    reasons = next((c["reasons"] for c in changed if target and c["proposal"] == target["id"]), [])
    out["decision_invalidated"] = {"path": lc["path"], "reasons": reasons,
                                   "outcome": "pass" if "existing_label_changed" in reasons else "fail"}
    cid = target["asset"]["collection_id"] if target else None
    r = s.scan(s.person(TEST_CHAMPION), cid)
    rows = {p["asset"]["path"]: row_for(p) for p in s.results(r["scan_run_id"])["proposals"]}
    new = rows.get(lc["path"], {})
    ok = new.get("label_id") == lc["new_label_id"] and new.get("existing_level") == lc.get("new_level")
    out["new_label_after_rescan"] = {**new, "expected_label_id": lc["new_label_id"], "expected_level": lc.get("new_level"),
                                     "outcome": "pass" if ok else "fail"}
    out["audit_trail"] = audit_trail(s, target["asset"]["id"]) if target else []
    out["mapping_audit"] = [{"id": e["id"], "event_type": e["event_type"], "actor": e["actor_id"], "at": e["ts"],
                             "label_guid": (e.get("details") or {}).get("label_guid"), "level": e.get("final_label")}
                            for t in ("label_mapping_resolved", "label_mapping_pending")
                            for e in s.audit_events(s.person("u-auditor"), {"event_type": t})]
    out["summary"] = {"invalidated": out["decision_invalidated"]["outcome"], "new_label": out["new_label_after_rescan"]["outcome"],
                      "audit_ok": s.verify_audit_chain()}
    return out


REHEARSAL_LABELS = {"confidential": "a1000000-0000-4000-8000-000000000003",
                    "internal": "b2000000-0000-4000-8000-0000000000aa",
                    "board_restricted": "a1000000-0000-4000-8000-000000000004"}
REHEARSAL_DRIVE, REHEARSAL_SITE = "drv-pilot", "site-pilot"


def rehearsal_graph():
    """SIMULATED SharePoint library with fictional files (tests/fake_graph.py). Shared by the self-test and
    tools/demo_rehearsal.py. Returns (fake_graph, expect, label_fn); the caller starts and stops it."""
    from tests.fake_graph import FakeGraph, TENANT
    docs = os.path.join(ROOT, "sample_data", "documents")

    def rd(name):
        with open(os.path.join(docs, name), "rb") as f:
            return f.read()
    # CONF/BOARD are in the seeded customer mapping; NEW is not (as a tenant's own label IDs would not be),
    # so the pilot's admin mapping step creates an audited label_mapping_resolved event.
    CONF, INTERNAL, BOARD = (REHEARSAL_LABELS[k] for k in ("confidential", "internal", "board_restricted"))
    lab = lambda g: [{"sensitivityLabelId": g, "assignmentMethod": "standard", "tenantId": TENANT}]
    fg = FakeGraph()
    D, S = REHEARSAL_DRIVE, REHEARSAL_SITE
    fg.add_item(D, S, "f-lab", "labeled.docx", rd("payroll_march_2026.docx"), labels=lab(CONF))
    fg.add_item(D, S, "f-unl", "unlabeled.docx", rd("بيانات_الموظفين.docx"))
    fg.add_item(D, S, "f-dke", "protected-dke.xlsx", rd("merger_model_dke.xlsx"), error=(423, "fileDoubleKeyEncrypted"))
    fg.add_item(D, S, "f-down", "downgrade-check.docx", rd("payroll_march_2026.docx"), labels=lab(BOARD))
    fg.add_folder(D, S, "d-fin", "Finance")
    fg.add_folder(D, S, "d-2026", "2026", parent="d-fin")
    fg.add_item(D, S, "f-nest", "nested.docx", rd("legacy_finance_note.docx"), labels=lab(CONF), parent="d-2026")
    fg.add_folder(D, S, "d-hr", "HR-restricted", forbidden=True)
    fg.add_item(D, S, "f-hr", "secret.docx", b"x", parent="d-hr")
    fg.add_item("drv-sibling", S, "f-sib", "sibling.docx", rd("payroll_march_2026.docx"), labels=lab(CONF))
    fg.allowed_drives, fg.allowed_sites, fg.roles = {D}, set(), ["Lists.SelectedOperations.Selected"]
    expect = {"items": {"/labeled.docx": {"label_status": "labeled", "label_id": CONF, "level": "confidential"},
                        "/Finance/2026/nested.docx": {"label_status": "labeled", "label_id": CONF, "level": "confidential"},
                        "/unlabeled.docx": {"label_status": "unlabeled"},
                        "/protected-dke.xlsx": {"label_status": "extraction_failed", "flags_include": ["label_unavailable"]},
                        "/downgrade-check.docx": {"label_status": "labeled", "label_id": BOARD, "level": "board_restricted",
                                                  "flags_include": ["would_downgrade"]}},
              "label_change": {"path": "/labeled.docx", "new_label_id": INTERNAL, "new_level": "internal"},
              "label_mapping": {CONF: "confidential", INTERNAL: "internal", BOARD: "board_restricted"}}
    return fg, expect, lab


def self_test(out_dir=None):
    """Rehearsal on the SIMULATED Graph with fictional sample documents."""
    from unittest import mock
    from tests.fake_graph import TENANT
    fg, expect, lab = rehearsal_graph()
    INTERNAL, D, S = REHEARSAL_LABELS["internal"], REHEARSAL_DRIVE, REHEARSAL_SITE
    fg.start()
    cfg = {"tenant_id": TENANT, "client_id": "test-app", "site_id": S, "drive_id": D, "credential": {"type": "secret_env", "env": "GTCC_SELFTEST_SECRET"},
           "graph_base": fg.base + "/v1.0", "authority": fg.base}
    prov = "simulated (tests/fake_graph.py on 127.0.0.1; fictional sample documents; not Microsoft Graph)"
    db = os.path.join(out_dir or tempfile.mkdtemp(), "pilot_selftest.sqlite3")
    try:
        with mock.patch.dict(os.environ, {"GTCC_SELFTEST_SECRET": "not-a-real-secret"}):
            s = open_service(db, fresh=True)
            b = baseline(s, cfg, expect, prov)
            fg.change_label(D, "f-lab", lab(INTERNAL))      # label-only change: eTag moves, cTag does not
            s2 = Service(db, seed.BASE_DIR)
            r = recheck(s2, expect, prov)
        b["graph_methods_seen"] = sorted({m for m, _, _ in fg.log})
        b["sibling_drive_calls"] = [x for x in fg.log if "drv-sibling" in x[1]]
        return {"baseline": b, "recheck": r, "db": db}
    finally:
        fg.stop()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("phase", choices=["baseline", "recheck", "self-test"])
    ap.add_argument("--db", default=os.path.join(ROOT, "data", "pilot.sqlite3"))
    ap.add_argument("--collection-config")
    ap.add_argument("--expect")
    ap.add_argument("--out")
    ap.add_argument("--fresh", action="store_true", help="reset the pilot database first (fictional seed + sample policy)")
    a = ap.parse_args(argv)
    if a.phase == "self-test":
        res = self_test()  # temp database; never written next to evidence
        ok = res["baseline"]["summary"]["items_pass"] == res["baseline"]["summary"]["items_total"] and \
            res["recheck"]["summary"]["invalidated"] == res["recheck"]["summary"]["new_label"] == "pass"
    else:
        with open(a.expect, encoding="utf-8") as f:
            expect = json.load(f)
        s = open_service(a.db, a.fresh)
        if a.phase == "baseline":
            with open(a.collection_config, encoding="utf-8") as f:
                cfg = json.load(f)
            res = baseline(s, cfg, expect, "live (Microsoft Graph v1.0 via the platform)")
            ok = res["summary"]["items_pass"] == res["summary"]["items_total"]
        else:
            res = recheck(s, expect, "live (Microsoft Graph v1.0 via the platform)")
            ok = res["summary"]["invalidated"] == res["summary"]["new_label"] == "pass"
    text = json.dumps(res, indent=2, ensure_ascii=False, default=str)
    if a.out:
        os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(text + "\n")
    print(text[:4000])
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
