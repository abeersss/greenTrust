"""Access-boundary and label-retrieval probe for a NON-PRODUCTION Microsoft 365 test tenant.

Runs a fixed, read-only matrix of Microsoft Graph v1.0 calls with the app's own app-only token
and writes an evidence JSON file (HTTP status, Graph request-id, redacted error body, decoded
token claims without signature). File access and label retrieval are judged separately.

    # live run (results labelled "live"); secret comes from the environment, never the command line
    export GTCC_CLIENT_SECRET=...            # test tenant only; prefer --cert-key/--cert-thumbprint
    python tools/tenant_probe.py --config probe.json --grant site --out evidence/<date>/probe_site.json
    python tools/tenant_probe.py --config probe.json --grant list --out evidence/<date>/probe_list.json

    # self-test against the local fake Graph (results labelled "simulated"; proves the probe, not the tenant)
    python tools/tenant_probe.py --self-test --grant list

probe.json (identifiers only, no secrets):
    {"tenant_id": "...", "client_id": "...",
     "approved_site_id": "...", "approved_drive_id": "...",
     "sibling_drive_id": "...   (another library in the SAME site)",
     "other_site_id": "...", "other_drive_id": "... (a library in the other site)",
     "labeled_item_id": "...    (in approved drive; fictional .docx labelled by the tester)",
     "expected_label_id": "...  (GUID of the label the tester applied)",
     "unlabeled_item_id": "...  (in approved drive, no label)",
     "sibling_item_id": "...    (in sibling drive)",
     "optional": {"encrypted_item_id": "...", "dke_item_id": "...", "nested_labeled_item_id": "... (sub-folder, same label)"}}

Safety: the probe refuses to run if the token carries a tenant-wide SharePoint/Files application
permission (e.g. Sites.Read.All, Files.Read.All) unless --allow-tenant-wide is given, because
that would invalidate the boundary test and is outside the approved scope. It never writes.
"""
import argparse
import base64
import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from gtcc.connectors import AccessDenied  # noqa: E402
from gtcc.graph import GraphClient, GraphError, ClientSecretCredential, parse_extract_response  # noqa: E402

TENANT_WIDE = {"Sites.Read.All", "Sites.ReadWrite.All", "Sites.Manage.All", "Sites.FullControl.All",
               "Files.Read.All", "Files.ReadWrite.All"}
KEEP_CLAIMS = ("aud", "iss", "tid", "appid", "azp", "idtyp", "roles", "scp", "iat", "nbf", "exp", "ver")


def decode_claims(token):
    """Payload only; header/signature are dropped so the evidence cannot be replayed."""
    p = token.split(".")[1]
    claims = json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)))
    return {k: claims[k] for k in KEEP_CLAIMS if k in claims}


def matrix(cfg, grant):
    """(check id, method, path, expected status, judged as). Expectations depend on the grant type:
    a Sites.Selected *site* grant covers every library in that site, a Lists.SelectedOperations.Selected
    *list* grant covers only that library (Microsoft Learn, 'Overview of Selected permissions')."""
    a, s, o = cfg["approved_drive_id"], cfg["sibling_drive_id"], cfg["other_drive_id"]
    sib_expect = 200 if grant == "site" else 403
    rows = [
        ("site_approved_get", "GET", f"/sites/{cfg['approved_site_id']}", 200 if grant == "site" else None, "file_access"),
        ("site_other_get", "GET", f"/sites/{cfg['other_site_id']}", 403, "file_access"),
        ("drive_approved_list", "GET", f"/drives/{a}/root/children", 200, "file_access"),
        ("drive_sibling_list", "GET", f"/drives/{s}/root/children", sib_expect, "file_access"),
        ("drive_other_site_list", "GET", f"/drives/{o}/root/children", 403, "file_access"),
        ("item_approved_content", "GET", f"/drives/{a}/items/{cfg['labeled_item_id']}/content", 200, "file_access"),
        ("item_sibling_content", "GET", f"/drives/{s}/items/{cfg['sibling_item_id']}/content", sib_expect, "file_access"),
        ("label_approved_labeled", "POST", f"/drives/{a}/items/{cfg['labeled_item_id']}/extractSensitivityLabels", 200, "label_retrieval"),
        ("label_approved_unlabeled", "POST", f"/drives/{a}/items/{cfg['unlabeled_item_id']}/extractSensitivityLabels", 200, "label_retrieval"),
        ("label_sibling", "POST", f"/drives/{s}/items/{cfg['sibling_item_id']}/extractSensitivityLabels", sib_expect, "label_retrieval"),
    ]
    opt = cfg.get("optional", {})
    if opt.get("encrypted_item_id"):
        rows.append(("label_encrypted", "POST", f"/drives/{a}/items/{opt['encrypted_item_id']}/extractSensitivityLabels", 200, "label_retrieval"))
    if opt.get("nested_labeled_item_id"):  # labeled file in a sub-folder of the approved library, same expected label
        rows.append(("label_nested_labeled", "POST", f"/drives/{a}/items/{opt['nested_labeled_item_id']}/extractSensitivityLabels", 200, "label_retrieval"))
    if opt.get("dke_item_id"):  # documented: 423 fileDoubleKeyEncrypted
        rows.append(("label_dke", "POST", f"/drives/{a}/items/{opt['dke_item_id']}/extractSensitivityLabels", 423, "label_retrieval"))
    return rows


def run(client, cfg, grant, provenance, allow_tenant_wide=False):
    claims = decode_claims(client.cred.token())
    broad = sorted(set(claims.get("roles", [])) & TENANT_WIDE)
    ev = {"provenance": provenance, "grant_type": grant, "checked_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
          "graph_base": client.base, "token_claims": claims, "tenant_wide_roles_in_token": broad, "results": []}
    if broad and not allow_tenant_wide:
        ev["aborted"] = f"token carries tenant-wide roles {broad}; boundary test would be meaningless and is outside approved scope"
        return ev
    for cid, method, path, expect, kind in matrix(cfg, grant):
        n0 = len(client.calls)
        row = {"check": cid, "kind": kind, "method": method, "path": path, "expected_status": expect}
        try:
            body = client.request(method, path, raw=path.endswith("/content"))
            row["status"] = client.calls[-1]["status"]
            if path.endswith("/content"):
                row["body"] = {"bytes": len(body[0])}
            elif cid.startswith("label_"):
                lab = parse_extract_response(body, cfg["tenant_id"], client.calls[-1]["request_id"])
                row["body"] = {"labels": body.get("value", {}).get("labels", []), "interpreted": {k: lab[k] for k in ("status", "label_id", "assignment_method", "code")}}
            elif "value" in body:
                row["body"] = {"items": len(body["value"]), "ids": [i.get("id") for i in body["value"]][:20]}
            else:
                row["body"] = {"id": body.get("id")}
        except AccessDenied as e:
            row.update(status=e.status, body={"error_code": e.code})
        except GraphError as e:
            row.update(status=e.status, body={"error_code": e.code, "message": e.message})
        row["request_ids"] = [c["request_id"] for c in client.calls[n0:]]
        row["attempts"] = len(client.calls) - n0
        row["outcome"] = judge(row, cfg)
        ev["results"].append(row)
    ev["summary"] = summarize(ev["results"])
    return ev


def judge(row, cfg):
    if row["expected_status"] is None:
        return "informational"
    if row["status"] != row["expected_status"]:
        return "fail"
    interp = row.get("body", {}).get("interpreted")
    if row["check"] in ("label_approved_labeled", "label_nested_labeled"):
        return "pass" if interp and interp["status"] == "labeled" and interp["label_id"] == cfg["expected_label_id"] else "fail"
    if row["check"] == "label_approved_unlabeled":
        return "pass" if interp and interp["status"] == "unlabeled" else "fail"
    if row["check"] == "label_dke":
        return "pass" if row["body"].get("error_code") == "fileDoubleKeyEncrypted" else "fail"
    return "pass"


def summarize(rows):
    out = {}
    for kind in ("file_access", "label_retrieval"):
        rs = [r for r in rows if r["kind"] == kind and r["outcome"] != "informational"]
        out[kind] = "pass" if rs and all(r["outcome"] == "pass" for r in rs) else "fail"
    return out


def self_test(grant):
    from tests.fake_graph import FakeGraph, TENANT
    fg = FakeGraph()
    L = "aaaaaaaa-0000-4000-8000-000000000003"
    fg.add_item("drv-ok", "site-ok", "it-lab", "labeled.docx", b"x", labels=[{"sensitivityLabelId": L, "assignmentMethod": "standard", "tenantId": TENANT}])
    fg.add_item("drv-ok", "site-ok", "it-unl", "plain.docx", b"y")
    fg.add_item("drv-ok", "site-ok", "it-dke", "dke.xlsx", b"z", error=(423, "fileDoubleKeyEncrypted"))
    fg.add_folder("drv-ok", "site-ok", "fold", "Finance")
    fg.add_item("drv-ok", "site-ok", "it-nest", "nested.docx", b"n", labels=[{"sensitivityLabelId": L, "assignmentMethod": "standard", "tenantId": TENANT}], parent="fold")
    fg.add_item("drv-sib", "site-ok", "it-sib", "sib.docx", b"s")
    fg.add_item("drv-other", "site-other", "it-oth", "oth.docx", b"o")
    fg.allowed_drives = {"drv-ok", "drv-sib"} if grant == "site" else {"drv-ok"}
    fg.allowed_sites = {"site-ok"} if grant == "site" else set()
    fg.roles = ["Sites.Selected"] if grant == "site" else ["Lists.SelectedOperations.Selected"]
    fg.start()
    try:
        cred = ClientSecretCredential(TENANT, "test-app", "not-a-secret", authority=fg.base)
        client = GraphClient(cred, base_url=fg.base + "/v1.0", sleep=lambda s: None)
        cfg = {"tenant_id": TENANT, "client_id": "test-app", "approved_site_id": "site-ok", "approved_drive_id": "drv-ok",
               "sibling_drive_id": "drv-sib", "other_site_id": "site-other", "other_drive_id": "drv-other",
               "labeled_item_id": "it-lab", "expected_label_id": L, "unlabeled_item_id": "it-unl", "sibling_item_id": "it-sib",
               "optional": {"dke_item_id": "it-dke", "nested_labeled_item_id": "it-nest"}}
        return run(client, cfg, grant, "simulated (tests/fake_graph.py on 127.0.0.1; not Microsoft Graph)")
    finally:
        fg.stop()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config")
    ap.add_argument("--grant", choices=["site", "list"], required=True)
    ap.add_argument("--out")
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--cert-key")
    ap.add_argument("--cert-thumbprint")
    ap.add_argument("--allow-tenant-wide", action="store_true", help="only with explicit written authorization")
    a = ap.parse_args(argv)
    if a.self_test:
        ev = self_test(a.grant)
    else:
        with open(a.config, encoding="utf-8") as f:
            cfg = json.load(f)
        if a.cert_key:
            from gtcc.graph import CertificateCredential
            cred = CertificateCredential(cfg["tenant_id"], cfg["client_id"], a.cert_key, a.cert_thumbprint)
        else:
            secret = os.environ.get("GTCC_CLIENT_SECRET")
            if not secret:
                sys.exit("set GTCC_CLIENT_SECRET (test tenant only) or pass --cert-key/--cert-thumbprint")
            cred = ClientSecretCredential(cfg["tenant_id"], cfg["client_id"], secret)
        ev = run(GraphClient(cred), cfg, a.grant, "live (Microsoft Graph v1.0)", a.allow_tenant_wide)
    text = json.dumps(ev, indent=2)
    if a.out:
        os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(text + "\n")
    print(json.dumps({"provenance": ev["provenance"], "grant": a.grant, "aborted": ev.get("aborted"), "summary": ev.get("summary"),
                      "rows": [(r["check"], r["status"], r["expected_status"], r["outcome"]) for r in ev.get("results", [])]}, indent=1))
    return 0 if ev.get("summary", {}) == {"file_access": "pass", "label_retrieval": "pass"} else 1


if __name__ == "__main__":
    sys.exit(main())
