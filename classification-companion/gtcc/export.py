"""Audit export. Contains identifiers, labels, hashes, actions and reviewer reasons only:
no document content, no extracted text, no policy text."""
import csv
import io

FIELDS = ["id", "ts", "event_type", "actor_id", "actor_role", "asset_id", "asset_name", "asset_version", "content_hash",
          "policy_version", "proposed_label", "reviewer_action", "reason", "final_label", "outcome", "prev_hash", "hash"]


def export_audit(svc, actor, fmt="json"):
    events = list(reversed(svc.audit_events(actor)))
    rows = [{k: e.get(k) for k in FIELDS} for e in events]
    svc.audit("audit_exported", actor, details={"format": fmt, "events": len(rows)})
    if fmt == "csv":
        buf = io.StringIO()
        w = csv.DictWriter(buf, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
        return {"format": "csv", "content": buf.getvalue()}
    return {"format": "json", "events": rows, "chain": svc.verify_audit_chain()}
