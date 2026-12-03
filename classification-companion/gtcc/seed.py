"""Seed / reset the local demo, and a scripted end-to-end walkthrough (used by `python -m gtcc demo`)."""
import os

from . import service as svc_mod

LEVELS = [
    {"id": "public", "name_en": "Public", "name_ar": "عام", "rank": 1, "color": "#2e7d32", "aliases": [], "custom": False},
    {"id": "internal", "name_en": "Internal", "name_ar": "داخلي", "rank": 2, "color": "#1565c0", "aliases": [], "custom": False},
    {"id": "confidential", "name_en": "Confidential", "name_ar": "سري", "rank": 3, "color": "#c62828", "aliases": [], "custom": False},
    {"id": "board_restricted", "name_en": "Board Restricted", "name_ar": "مقيد لمجلس الإدارة", "rank": 4, "color": "#6a1b9a",
     "aliases": [], "custom": True},
]

# Fictional identities only (example.org is reserved for documentation).
PEOPLE = [
    ("u-admin", "Layla Admin (fictional)", "ليلى — مسؤولة النظام (وهمية)", "admin", ["mock-sp", "local-demo"]),
    ("u-champion", "Omar Champion (fictional)", "عمر — رائد البيانات (وهمي)", "champion", ["mock-sp", "local-demo"]),
    ("u-steward-sara", "Sara Steward (fictional)", "سارة — أمينة البيانات (وهمية)", "steward", ["mock-sp"]),
    ("u-steward-khalid", "Khalid Steward (fictional)", "خالد — أمين البيانات (وهمي)", "steward", ["local-demo"]),
    ("u-owner-noura", "Noura Owner (fictional)", "نورة — مالكة البيانات (وهمية)", "owner", ["mock-sp", "local-demo"]),
    ("u-auditor", "Ahmed Auditor (fictional)", "أحمد — المدقق (وهمي)", "auditor", []),
]

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read_sample_policy(lang):
    with open(os.path.join(BASE_DIR, "sample_data", "policy", f"policy_{lang}.md"), encoding="utf-8") as f:
        return f.read()


def reset(db_path, engine_config=None):
    """Delete the local database and recreate the fictional demo state. Source files are never touched."""
    for suffix in ("", "-wal", "-shm", "-journal"):
        if os.path.exists(db_path + suffix):
            os.remove(db_path + suffix)
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    s = svc_mod.Service(db_path, BASE_DIR, engine_config)
    import json
    for pid, name, name_ar, role, scopes in PEOPLE:
        s.db.execute("INSERT INTO person (id,display_name,display_name_ar,email,role,scopes,active) VALUES (?,?,?,?,?,?,1)",
                     (pid, name, name_ar, pid.replace("u-", "") + "@example.org", role, json.dumps(scopes)))
    s.db.execute("INSERT INTO collection (id,name,connector_kind,config,owner_id,steward_id) VALUES (?,?,?,?,?,?)",
                 ("mock-sp", "Mock SharePoint — Corporate Documents (simulated Microsoft Graph)", "mock_graph",
                  json.dumps({"manifest": "sample_data/mock_sharepoint/library_manifest.json", "content_dir": "sample_data/documents"}),
                  "u-owner-noura", "u-steward-sara"))
    s.db.execute("INSERT INTO collection (id,name,connector_kind,config,owner_id,steward_id) VALUES (?,?,?,?,?,?)",
                 ("local-demo", "Local folder — sample_data/local_folder_demo", "local_folder",
                  json.dumps({"folder": "sample_data/local_folder_demo"}), "u-owner-noura", "u-steward-khalid"))
    with open(os.path.join(BASE_DIR, "sample_data", "mock_sharepoint", "library_manifest.json"), encoding="utf-8") as f:
        man = json.load(f)
    names = {l["id"]: l["name"] for l in man["tenantLabels"]}
    for guid, level in man["customerLabelMapping"].items():
        if guid.startswith("_"):
            continue
        s.db.execute("INSERT INTO label_mapping (label_guid,level_id,status,display_name,source,first_seen,updated_by,updated_at) VALUES (?,?,?,?,?,?,?,?)",
                     (guid, level, "mapped", names.get(guid), "customer_mapping_seed", svc_mod.now(), "seed", svc_mod.now()))
    s.audit("demo_reset", None, details={"note": "fictional demo data seeded", "label_mappings": len(man["customerLabelMapping"]) - 1})
    admin = s.person("u-admin")
    s.save_draft(admin, "Northwind Example Co. — Information Classification Policy (FICTIONAL)",
                 [{"lang": "en", "text": read_sample_policy("en")}, {"lang": "ar", "text": read_sample_policy("ar")}],
                 [dict(lv) for lv in LEVELS])
    return s


def resolve_and_approve_sample_policy(s):
    admin = s.person("u-admin")
    d = s.draft_policy()
    for f in d["flags"]:
        if f["kind"] == "unclear":
            s.resolve_flag(admin, f["id"], "dismiss_not_a_rule", "Vague clause; not enforceable as a classification rule.")
        else:
            s.resolve_flag(admin, f["id"], "route_to_review", "Policy owner to clarify; send matching files to a reviewer.")
    return s.approve_draft(admin, "Initial approved rule set for the demo.")


def run_demo(s, out=print):
    """Scripted walkthrough. Returns a dict of the key ids so tests can assert on them."""
    p = s.person
    out("== 1. Policy setup ==")
    d = s.draft_policy()
    out(f"Extracted {len(d['rules'])} candidate rules, {len(d['flags'])} flags: " + ", ".join(f["id"] for f in d["flags"]))
    pol = resolve_and_approve_sample_policy(s)
    out(f"Approved policy version v{pol['version_no']} (rules hash {pol['rules_hash'][:12]})")

    out("== 2. Scope preview + scan (mock SharePoint) ==")
    prev = s.preview_scope("mock-sp")
    out(f"{len(prev['items'])} files in scope: " + ", ".join(i["name"] for i in prev["items"]))
    r = s.scan(p("u-champion"), "mock-sp")
    out(f"Scan run {r['scan_run_id']}: {r['items']} proposals, flags {r['summary']}; labels applied by scan: 0")
    res = {x["asset"]["name"]: x for x in s.results(r["scan_run_id"])["proposals"]}
    for name, x in res.items():
        out(f"  {name:38} label={x['asset_version'].get('label_status') or '-':18} existing={x['asset_version']['existing_label'] or '-':13} "
            f"proposed={x['proposed_level'] or '-':16} "
            f"rules={','.join(x['rule_ids']) or '-':10} flags={','.join(x['flags']) or '-'}")

    out("== 3. Human review ==")
    sara, noura = p("u-steward-sara"), p("u-owner-noura")
    payroll = res["payroll_march_2026.docx"]
    s.decide(sara, payroll["id"], "confirm")
    out(f"Sara confirmed Confidential for payroll (proposal {payroll['id']})")
    news = res["staff_newsletter_nov_2026.md"]
    s.decide(sara, news["id"], "change", "public", "Comms approved this issue for the public careers page.")
    out(f"Sara changed newsletter Internal -> Public with a reason (proposal {news['id']})")
    notes = res["meeting_notes_misc.txt"]
    s.decide(sara, notes["id"], "escalate", reason="No rule matched; only the default clause applied. Owner to decide.")
    out(f"Sara escalated ambiguous meeting notes to the Data Owner (proposal {notes['id']})")
    cust = res["customer_list.txt"]
    s.decide(sara, cust["id"], "confirm")

    out("== 4. Simulated application ==")
    s.apply(sara, payroll["id"])
    out("Payroll: label approved event + separate simulated application event recorded")
    for label, pid in (("pending vendor contract", res["vendor_contract_draft.txt"]["id"]), ("escalated meeting notes", notes["id"])):
        try:
            s.apply(sara, pid)
        except svc_mod.Invalid as e:
            out(f"Blocked as expected ({label}): {e}")
    s.simulate_external_edit(p("u-admin"), "mock-sp", cust["asset"]["external_id"])
    try:
        s.apply(sara, cust["id"])
    except svc_mod.Invalid as e:
        out(f"Blocked as expected (customer list edited after approval): {e}")
    try:
        s.apply(p("u-champion"), news["id"])
    except svc_mod.Forbidden as e:
        out(f"Blocked as expected (Data Champion may not apply): {e}")
    s.decide(noura, notes["id"], "confirm", reason="Owner reviewed: routine internal notes; default clause is correct.")
    s.apply(noura, notes["id"])
    out("Data Owner resolved the escalation and the label was applied in simulation")
    out("== 5. Audit ==")
    out(f"Audit events: {len(s.audit_events(p('u-auditor')))}, hash chain: {s.verify_audit_chain()}")
    out(f"Simulated labels: " + ", ".join(f"{x['name']}={x['level_id']}" for x in s.simulated_labels()))
    return {"payroll": payroll["id"], "newsletter": news["id"], "notes": notes["id"], "customer": cust["id"],
            "vendor": res["vendor_contract_draft.txt"]["id"], "results": res}
