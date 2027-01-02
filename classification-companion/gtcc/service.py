"""Core workflow: policy versions, scans, review, simulated application, audit.

This module knows nothing about HTTP or Microsoft. It talks to sources only through the
`Connector` interface and to inference only through `InferenceEngine`.
"""
import datetime as dt
import hashlib
import json
import os
import threading

from . import extract, inference, policy as policy_mod, store
from .connectors import AccessDenied, LocalFolderConnector, MockGraphConnector, SourceError

ROLE_PERMS = {
    "admin": {"policy.edit", "policy.approve", "scan.run", "collection.manage", "people.manage", "demo.control", "audit.read"},
    "champion": {"scan.run", "audit.read"},
    "steward": {"scan.run", "review.decide", "label.apply", "audit.read"},
    "owner": {"review.resolve_escalation", "label.apply", "audit.read"},
    "auditor": {"audit.read"},
}
FLAGS_REQUIRING_REASON = {"ambiguous", "conflict", "existing_label_conflict", "unreadable", "model_rules_disagree", "model_unverifiable",
                          "label_unmapped", "label_unavailable", "access_denied"}
# Label statuses that mean "we do not know what label is on the file" -> human review, never "unlabeled".
LABEL_UNKNOWN = {"extraction_failed", "access_denied", "error", "foreign_label_only"}


class Forbidden(Exception):
    pass


class Invalid(Exception):
    pass


def now():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def _j(v):
    return json.dumps(v, ensure_ascii=False, sort_keys=True)


def _l(s, default=None):
    return json.loads(s) if s else default


class Service:
    def __init__(self, db_path: str, base_dir: str, engine_config=None):
        self.db_path = db_path
        self.base_dir = base_dir
        self.lock = threading.RLock()
        self.db = store.connect(db_path)
        self.engine_config = engine_config or {"engine": "rules"}
        self.engine = inference.make_engine(self.engine_config)
        self._graph_cache = {}

    # ------------------------------------------------------------------ identity / authorization
    def person(self, pid):
        row = self.db.execute("SELECT * FROM person WHERE id=?", (pid,)).fetchone()
        if not row:
            raise Forbidden("unknown_user")
        p = dict(row)
        p["scopes"] = _l(p["scopes"], [])
        return p

    def require(self, actor, perm):
        if not actor["active"]:
            raise Forbidden("user_inactive")
        if perm not in ROLE_PERMS.get(actor["role"], set()):
            raise Forbidden(f"role_{actor['role']}_lacks_{perm}")

    def can_review_asset(self, person, asset, escalated=False):
        """Is `person` (now) an authorized reviewer for this asset?"""
        if not person["active"]:
            return False
        if person["role"] == "steward":
            return asset["collection_id"] in person["scopes"]
        if person["role"] == "owner":
            return escalated and asset["collection_id"] in person["scopes"]
        return False

    def people(self):
        out = []
        for r in self.db.execute("SELECT * FROM person ORDER BY rowid"):
            p = dict(r)
            p["scopes"] = _l(p["scopes"], [])
            out.append(p)
        return out

    def set_person_active(self, actor, pid, active):
        self.require(actor, "people.manage")
        with self.lock:
            self.db.execute("UPDATE person SET active=? WHERE id=?", (1 if active else 0, pid))
            self.audit("access_changed", actor, details={"person": pid, "active": bool(active)})

    def link_entra_identity(self, actor, pid, oid):
        """Provision a person for entra mode: tie the app's person row (role scopes) to an Entra object id."""
        import re
        self.require(actor, "people.manage")
        if not re.fullmatch(r"[0-9a-fA-F-]{36}", oid or ""):
            raise Invalid("oid_must_be_a_guid")
        self.person(pid)
        with self.lock:
            self.db.execute("UPDATE person SET entra_oid=NULL WHERE entra_oid=? AND id<>?", (oid.lower(), pid))
            self.db.execute("UPDATE person SET entra_oid=? WHERE id=?", (oid.lower(), pid))
            self.audit("identity_linked", actor, details={"person": pid, "entra_oid": oid.lower()})
        return self.person(pid)

    # ------------------------------------------------------------------ audit
    def audit(self, event_type, actor=None, asset=None, version=None, **fields):
        """Append-only, hash-chained. Callers pass identifiers and labels only — never content or policy text."""
        details = fields.pop("details", None)
        row = {
            "ts": now(), "event_type": event_type,
            "actor_id": actor["id"] if actor else "system", "actor_role": actor["role"] if actor else "system",
            "asset_id": asset["id"] if asset else None, "asset_name": asset["name"] if asset else None,
            "asset_version": version["version"] if version else None,
            "content_hash": ((version.get("content_hash") or "")[:16] or None) if version else None,
            "policy_version": fields.get("policy_version"), "proposed_label": fields.get("proposed_label"),
            "reviewer_action": fields.get("reviewer_action"), "reason": fields.get("reason"),
            "final_label": fields.get("final_label"), "outcome": fields.get("outcome"),
            "details": _j(details) if details is not None else None,
        }
        with self.lock:
            prev = self.db.execute("SELECT hash FROM audit_event ORDER BY id DESC LIMIT 1").fetchone()
            row["prev_hash"] = prev["hash"] if prev else "GENESIS"
            row["hash"] = hashlib.sha256((row["prev_hash"] + _j({k: row[k] for k in sorted(row) if k != "prev_hash"})).encode()).hexdigest()
            cols = ",".join(row)
            self.db.execute(f"INSERT INTO audit_event ({cols}) VALUES ({','.join('?' * len(row))})", tuple(row.values()))

    def audit_events(self, actor, filters=None):
        self.require(actor, "audit.read")
        filters = filters or {}
        q, args = "SELECT * FROM audit_event WHERE 1=1", []
        for k in ("event_type", "asset_id", "actor_id"):
            if filters.get(k):
                q += f" AND {k}=?"
                args.append(filters[k])
        rows = [dict(r) for r in self.db.execute(q + " ORDER BY id DESC", args)]
        for r in rows:
            r["details"] = _l(r["details"])
        return rows

    def verify_audit_chain(self):
        prev = "GENESIS"
        for r in self.db.execute("SELECT * FROM audit_event ORDER BY id"):
            r = dict(r)
            body = {k: r[k] for k in sorted(r) if k not in ("prev_hash", "id")}
            calc = hashlib.sha256((prev + _j({k: body[k] for k in sorted(body) if k != "hash"})).encode()).hexdigest()
            if r["prev_hash"] != prev or calc != r["hash"]:
                return {"ok": False, "broken_at": r["id"]}
            prev = r["hash"]
        return {"ok": True}

    # ------------------------------------------------------------------ policy
    def _policy_row(self, status):
        r = self.db.execute("SELECT * FROM policy_version WHERE status=? ORDER BY id DESC LIMIT 1", (status,)).fetchone()
        return self._policy_dict(r) if r else None

    @staticmethod
    def _policy_dict(r):
        d = dict(r)
        for k in ("sources", "levels", "rules", "flags"):
            d[k] = _l(d[k], [])
        return d

    def current_policy(self):
        return self._policy_row("approved")

    def draft_policy(self):
        return self._policy_row("draft")

    def policy_overview(self):
        hist = [dict(r) for r in self.db.execute(
            "SELECT id, version_no, status, title, rules_hash, created_by, created_at, approved_by, approved_at, approval_note FROM policy_version ORDER BY id DESC")]
        return {"approved": self.current_policy(), "draft": self.draft_policy(), "history": hist}

    def save_draft(self, actor, title, sources, levels):
        self.require(actor, "policy.edit")
        self._validate_levels(levels)
        sources = [s for s in sources if s.get("text", "").strip()]
        if not sources:
            raise Invalid("policy_text_required")
        ext = policy_mod.extract_rules(sources, levels)
        with self.lock:
            self.db.execute("DELETE FROM policy_version WHERE status='draft'")
            self.db.execute(
                "INSERT INTO policy_version (status,title,sources,levels,rules,flags,created_by,created_at) VALUES ('draft',?,?,?,?,?,?,?)",
                (title, _j(sources), _j(levels), _j(ext["rules"]), _j(ext["flags"]), actor["id"], now()))
            self.audit("policy_draft_extracted", actor, details={"rules": len(ext["rules"]), "flags": len(ext["flags"]),
                                                                 "languages": [s["lang"] for s in sources], "extracted_by": "rules-extractor"})
        return self.draft_policy()

    def draft_from_current(self, actor):
        self.require(actor, "policy.edit")
        cur = self.current_policy()
        if not cur:
            raise Invalid("no_approved_policy")
        with self.lock:
            self.db.execute("DELETE FROM policy_version WHERE status='draft'")
            self.db.execute(
                "INSERT INTO policy_version (status,title,sources,levels,rules,flags,created_by,created_at) VALUES ('draft',?,?,?,?,?,?,?)",
                (cur["title"], _j(cur["sources"]), _j(cur["levels"]), _j(cur["rules"]), _j(cur["flags"]), actor["id"], now()))
        return self.draft_policy()

    @staticmethod
    def _validate_levels(levels):
        if not levels:
            raise Invalid("levels_required")
        ids = [lv.get("id") for lv in levels]
        if len(set(ids)) != len(ids) or not all(ids):
            raise Invalid("level_ids_must_be_unique")
        for lv in levels:
            if not lv.get("name_en") and not lv.get("name_ar"):
                raise Invalid("level_name_required")
            lv["rank"] = int(lv.get("rank", 0))
            lv.setdefault("aliases", [])

    def _update_draft(self, draft):
        draft["flags"] = policy_mod.refresh_flags(draft["rules"], draft["flags"])
        self.db.execute("UPDATE policy_version SET levels=?, rules=?, flags=? WHERE id=?",
                        (_j(draft["levels"]), _j(draft["rules"]), _j(draft["flags"]), draft["id"]))

    def update_levels(self, actor, levels):
        self.require(actor, "policy.edit")
        self._validate_levels(levels)
        with self.lock:
            d = self._need_draft()
            d["levels"] = levels
            self._update_draft(d)
        return self.draft_policy()

    def _need_draft(self):
        d = self.draft_policy()
        if not d:
            raise Invalid("no_draft_policy")
        return d

    def update_rule(self, actor, rule_id, changes):
        self.require(actor, "policy.edit")
        with self.lock:
            d = self._need_draft()
            rule = next((r for r in d["rules"] if r["id"] == rule_id), None)
            if rule is None:
                if not changes.get("new"):
                    raise Invalid("unknown_rule")
                rule = {"id": rule_id, "clause_number": changes.get("clause_number", ""), "sources": changes.get("sources", []),
                        "keywords": [], "patterns": [], "rule_type": "match", "enabled": True, "extracted_by": "administrator", "issues": []}
                d["rules"].append(rule)
            level_ids = {lv["id"] for lv in d["levels"]}
            if "level_id" in changes:
                if changes["level_id"] not in level_ids and changes["level_id"] is not None:
                    raise Invalid("unknown_level")
                rule["level_id"] = changes["level_id"]
            if "keywords" in changes:
                rule["keywords"] = [k.strip() for k in changes["keywords"] if k and k.strip()]
            if "patterns" in changes:
                import re
                for p in changes["patterns"]:
                    try:
                        re.compile(p)
                    except re.error:
                        raise Invalid("invalid_pattern")
                rule["patterns"] = [p for p in changes["patterns"] if p]
            if "enabled" in changes:
                rule["enabled"] = bool(changes["enabled"])
            if "rule_type" in changes and changes["rule_type"] in ("match", "default"):
                rule["rule_type"] = changes["rule_type"]
            rule["edited"] = True
            rule["issues"] = []
            self._update_draft(d)
            self.audit("policy_rule_edited", actor, details={"rule_id": rule_id, "fields": sorted(k for k in changes if k != "new")})
        return self.draft_policy()

    def resolve_flag(self, actor, flag_id, action, note=""):
        self.require(actor, "policy.edit")
        with self.lock:
            d = self._need_draft()
            flag = next((f for f in d["flags"] if f["id"] == flag_id), None)
            if not flag:
                raise Invalid("unknown_flag")
            if flag["kind"] == "unclear":
                if action == "dismiss_not_a_rule":
                    for r in d["rules"]:
                        if r["id"] in flag["rule_ids"]:
                            r["enabled"] = False
                elif action != "accept_as_is":
                    raise Invalid("invalid_resolution")
                elif any(not r.get("level_id") for r in d["rules"] if r["id"] in flag["rule_ids"]):
                    raise Invalid("rule_still_has_no_level")
            else:
                valid = {"route_to_review", "prefer_higher"} | {f"prefer_rule:{rid}" for rid in flag["rule_ids"]}
                if action not in valid:
                    raise Invalid("invalid_resolution")
            flag["resolution"] = {"action": action, "note": note, "by": actor["id"], "at": now()}
            self._update_draft(d)
            self.audit("policy_flag_resolved", actor, details={"flag": flag_id, "kind": flag["kind"], "action": action})
        return self.draft_policy()

    def approval_blockers(self, d):
        blockers = []
        for f in d["flags"]:
            if not f.get("resolution"):
                blockers.append({"code": "unresolved_flag", "flag": f["id"]})
        for r in d["rules"]:
            if not r["enabled"]:
                continue
            if not r.get("level_id"):
                blockers.append({"code": "rule_without_level", "rule": r["id"]})
            if r["rule_type"] == "match" and not (r["keywords"] or r.get("patterns")):
                blockers.append({"code": "rule_without_indicators", "rule": r["id"]})
        if not any(r["enabled"] and r["rule_type"] == "match" for r in d["rules"]):
            blockers.append({"code": "no_enabled_rules"})
        return blockers

    def approve_draft(self, actor, note=""):
        self.require(actor, "policy.approve")
        with self.lock:
            d = self._need_draft()
            blockers = self.approval_blockers(d)
            if blockers:
                raise Invalid("approval_blocked:" + ",".join(b.get("flag") or b.get("rule") or b["code"] for b in blockers))
            prev = self.current_policy()
            version_no = (prev["version_no"] + 1) if prev else 1
            rh = policy_mod.rules_hash(d["levels"], d["rules"])
            self.db.execute("UPDATE policy_version SET status='superseded' WHERE status='approved'")
            self.db.execute("UPDATE policy_version SET status='approved', version_no=?, rules_hash=?, approved_by=?, approved_at=?, approval_note=? WHERE id=?",
                            (version_no, rh, actor["id"], now(), note, d["id"]))
            self.audit("policy_version_approved", actor, policy_version=version_no,
                       details={"rules_hash": rh[:16], "rules_enabled": sum(1 for r in d["rules"] if r["enabled"]),
                                "levels": [lv["id"] for lv in d["levels"]]})
        return self.current_policy()

    # ------------------------------------------------------------------ collections / connectors
    def collections(self):
        out = []
        for r in self.db.execute("SELECT * FROM collection ORDER BY rowid"):
            c = dict(r)
            c["config"] = _l(c["config"], {})
            out.append(c)
        return out

    def collection(self, cid):
        r = self.db.execute("SELECT * FROM collection WHERE id=?", (cid,)).fetchone()
        if not r:
            raise Invalid("unknown_collection")
        c = dict(r)
        c["config"] = _l(c["config"], {})
        return c

    def _abs(self, p):
        return p if os.path.isabs(p) else os.path.join(self.base_dir, p)

    def connector(self, cid):
        c = self.collection(cid)
        if c["connector_kind"] == "local_folder":
            return LocalFolderConnector(self._abs(c["config"]["folder"]))
        if c["connector_kind"] == "mock_graph":
            row = self.db.execute("SELECT state FROM connector_state WHERE collection_id=?", (cid,)).fetchone()
            state = _l(row["state"], {}) if row else {}
            return MockGraphConnector(self._abs(c["config"]["manifest"]), self._abs(c["config"]["content_dir"]), state)
        if c["connector_kind"] == "graph":  # live, read-only; one library; credentials from env/cert, never the DB
            from .graph import build_connector
            if cid not in self._graph_cache:
                self._graph_cache[cid] = build_connector(c["config"])
            return self._graph_cache[cid]
        raise Invalid("unknown_connector")

    def add_graph_collection(self, actor, name, config, steward_id=None, owner_id=None):
        """Register ONE SharePoint library (drive) for read-only scanning via Microsoft Graph."""
        from .graph import validate_collection_config
        self.require(actor, "collection.manage")
        try:
            validate_collection_config(config)
        except ValueError as e:
            raise Invalid(str(e))
        cid = "graph-" + hashlib.sha256(f"{config['tenant_id']}/{config['drive_id']}".encode()).hexdigest()[:8]
        with self.lock:
            self.db.execute("INSERT OR REPLACE INTO collection (id,name,connector_kind,config,owner_id,steward_id) VALUES (?,?,?,?,?,?)",
                            (cid, name, "graph", _j(config), owner_id, steward_id))
            for pid in {steward_id, owner_id} - {None}:  # reviewers need the collection in their scope
                person = self.person(pid)
                if cid not in person["scopes"]:
                    self.db.execute("UPDATE person SET scopes=? WHERE id=?", (_j(person["scopes"] + [cid]), pid))
            self.audit("collection_added", actor, details={"collection": cid, "kind": "graph", "site_id": config["site_id"],
                                                          "drive_id": config["drive_id"], "credential": config.get("credential", {}).get("type", "secret_env")})
        self._graph_cache.pop(cid, None)
        return self.collection(cid)

    def add_local_collection(self, actor, name, folder, steward_id=None, owner_id=None):
        self.require(actor, "collection.manage")
        if not os.path.isdir(self._abs(folder)):
            raise Invalid("folder_not_found")
        cid = "local-" + hashlib.sha256(os.path.abspath(self._abs(folder)).encode()).hexdigest()[:8]
        with self.lock:
            self.db.execute("INSERT OR REPLACE INTO collection (id,name,connector_kind,config,owner_id,steward_id) VALUES (?,?,?,?,?,?)",
                            (cid, name, "local_folder", _j({"folder": folder}), owner_id, steward_id))
            self.audit("collection_added", actor, details={"collection": cid, "kind": "local_folder"})
        return self.collection(cid)

    def preview_scope(self, cid):
        """Files in scope, existing labels — no content is read beyond what's needed to list."""
        con = self.connector(cid)
        items = con.list_items()
        for it in items:
            lab = self.resolve_label(con.read_label(it["external_id"]), record=False)
            it["existing_label"], it["label_status"] = lab["level_id"], lab["status"]
            ext = it["name"].rsplit(".", 1)[-1].lower() if "." in it["name"] else ""
            it["supported_format"] = ("." + ext) in (extract.TEXT_EXT | extract.DOCX_EXT)
        return {"collection": self.collection(cid), "items": items, "connector_kind": con.kind, "read_only": True}

    # ------------------------------------------------------------------ scanning
    def _asset_id(self, cid, external_id):
        return "A-" + hashlib.sha256(f"{cid}|{external_id}".encode()).hexdigest()[:12]

    def scan(self, actor, cid):
        self.require(actor, "scan.run")
        pol = self.current_policy()
        if not pol:
            raise Invalid("no_approved_policy")
        coll = self.collection(cid)
        con = self.connector(cid)
        with self.lock:
            cur = self.db.execute("INSERT INTO scan_run (collection_id,policy_version_id,engine,started_by,started_at) VALUES (?,?,?,?,?)",
                                  (cid, pol["id"], self.engine.describe()["label"], actor["id"], now()))
            run_id = cur.lastrowid
            self.audit("scan_started", actor, policy_version=pol["version_no"],
                       details={"collection": cid, "scan_run": run_id, "engine": self.engine.name})
            summary = {}
            items = con.list_items()
            skipped = list(getattr(con, "skipped_folders", []))  # folders the source refused (recorded, never silently dropped)
            if skipped:
                summary["skipped_folders"] = len(skipped)
            for it in items:
                p = self._propose_item(run_id, coll, con, it, pol)
                for f in p["flags"] or ["clean"]:
                    summary[f] = summary.get(f, 0) + 1
            self.db.execute("UPDATE scan_run SET finished_at=?, item_count=?, summary=? WHERE id=?", (now(), len(items), _j(summary), run_id))
            self.audit("scan_completed", actor, policy_version=pol["version_no"],
                       details={"collection": cid, "scan_run": run_id, "items": len(items), "summary": summary, "labels_applied": 0,
                                "skipped_folders": skipped})
        return {"scan_run_id": run_id, "items": len(items), "summary": summary, "skipped_folders": skipped}

    # ------------------------------------------------------------------ existing labels
    def resolve_label(self, lab, record=True, actor=None):
        """Map a connector label result to an org level using the customer-approved mapping.
        A GUID without an approved mapping becomes status 'unmapped' and is queued for an admin."""
        lab = dict(lab)
        if lab["status"] == "labeled" and lab.get("label_id") and not lab.get("level_id"):
            row = self.db.execute("SELECT * FROM label_mapping WHERE label_guid=?", (lab["label_id"],)).fetchone()
            if row and row["status"] == "mapped":
                lab["level_id"] = row["level_id"]
            else:
                lab["status"] = "unmapped"
                if record and not row:
                    self.db.execute("INSERT INTO label_mapping (label_guid,status,source,first_seen) VALUES (?,?,?,?)",
                                    (lab["label_id"], "pending", "discovered_by_scan", now()))
                    self.audit("label_mapping_pending", actor, details={"label_guid": lab["label_id"]})
        return lab

    def label_mappings(self):
        return [dict(r) for r in self.db.execute("SELECT * FROM label_mapping ORDER BY status DESC, label_guid")]

    def set_label_mapping(self, actor, guid, level_id, note=""):
        """Admin resolves a customer label GUID -> approved level (or rejects it: stays unmapped)."""
        self.require(actor, "policy.edit")
        pol = self.current_policy() or self.draft_policy()
        if level_id is not None and level_id not in {lv["id"] for lv in pol["levels"]}:
            raise Invalid("unknown_level")
        status = "mapped" if level_id else "rejected"
        with self.lock:
            self.db.execute("""INSERT INTO label_mapping (label_guid,level_id,status,source,first_seen,updated_by,updated_at,note)
                               VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(label_guid) DO UPDATE SET level_id=excluded.level_id,
                               status=excluded.status, updated_by=excluded.updated_by, updated_at=excluded.updated_at, note=excluded.note""",
                            (guid, level_id, status, "admin", now(), actor["id"], now(), note))
            self.audit("label_mapping_resolved", actor, final_label=level_id, reason=note or None,
                       details={"label_guid": guid, "status": status, "note": "rescan to refresh affected proposals"})
        return self.label_mappings()

    def _propose_item(self, run_id, coll, con, it, pol):
        ext_id = it["external_id"]
        aid = self._asset_id(coll["id"], ext_id)
        lab = self.resolve_label(con.read_label(ext_id))
        existing = lab["level_id"]
        lang, unreadable, ver = None, None, None
        try:
            ver = con.item_version(ext_id)
            data = con.read_content(ext_id)
            try:
                text = extract.extract_text(it["name"], data)
                lang = extract.sniff_language(text)
                res = self.engine.propose(text, pol)
            except extract.Unreadable as e:
                res = {"method": "rules", "matched": [], "flags": ["unreadable"], "level_id": None, "rule_ids": [], "reason_code": "unreadable"}
                unreadable = e.code
            finally:
                data = text = None  # content is not retained anywhere
        except AccessDenied as e:
            res = {"method": "none", "matched": [], "flags": ["access_denied"], "level_id": None, "rule_ids": [], "reason_code": "access_denied"}
            unreadable = f"access_denied:{e.code or e.status}"
            ver = ver or {"version": None, "content_tag": None, "content_hash": None}
        except SourceError as e:
            res = {"method": "none", "matched": [], "flags": ["unreadable"], "level_id": None, "rule_ids": [], "reason_code": "unreadable"}
            unreadable = "source_error"
            ver = ver or {"version": None, "content_tag": None, "content_hash": None}
        flags = list(res["flags"])
        if lab["status"] == "unmapped":
            flags.append("label_unmapped")
        elif lab["status"] in LABEL_UNKNOWN and "access_denied" not in flags:
            flags.append("label_unavailable")
        if existing and res["level_id"] and existing != res["level_id"]:
            flags.append("existing_label_conflict")
            if self._rank(pol, res["level_id"]) < self._rank(pol, existing):
                flags.append("would_downgrade")
        ts = now()
        self.db.execute("""INSERT INTO asset (id,collection_id,external_id,name,path,language,owner_id,steward_id,first_seen,last_seen)
                           VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, path=excluded.path,
                           language=excluded.language, last_seen=excluded.last_seen""",
                        (aid, coll["id"], ext_id, it["name"], it["path"], lang, coll["owner_id"], coll["steward_id"], ts, ts))
        detail = {k: lab.get(k) for k in ("code", "http_status", "request_id", "assignment_method", "foreign_labels") if lab.get(k)}
        av = self.db.execute("""INSERT INTO asset_version (asset_id,version,content_tag,content_hash,existing_label,label_status,label_guid,label_detail,observed_at)
                                VALUES (?,?,?,?,?,?,?,?,?)""",
                             (aid, ver["version"], ver.get("content_tag"), ver["content_hash"], existing, lab["status"], lab.get("label_id"),
                              _j(detail), ts)).lastrowid
        # Older open proposals for this asset are superseded; their active decisions become stale.
        for old in self.db.execute("SELECT id,status FROM proposal WHERE asset_id=? AND status IN ('pending','escalated','approved')", (aid,)).fetchall():
            self.db.execute("UPDATE proposal SET status='superseded' WHERE id=?", (old["id"],))
            self.db.execute("UPDATE review_decision SET state='superseded' WHERE proposal_id=? AND state='active'", (old["id"],))
        pid = self.db.execute("""INSERT INTO proposal (scan_run_id,asset_id,asset_version_id,policy_version_id,proposed_level,rule_ids,matched,flags,
                                 reason_code,method,unreadable_code,created_at,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'pending')""",
                              (run_id, aid, av, pol["id"], res["level_id"], _j(res["rule_ids"]), _j(res["matched"]), _j(flags),
                               res["reason_code"], res["method"], unreadable, ts)).lastrowid
        asset = {"id": aid, "name": it["name"]}
        self.audit("proposal_created", None, asset, ver, policy_version=pol["version_no"], proposed_label=res["level_id"],
                   outcome="pending_review", details={"proposal": pid, "flags": flags, "rules": res["rule_ids"], "method": res["method"],
                                                      "existing_label": existing, "label_status": lab["status"], "label_guid": lab.get("label_id"),
                                                      "content_tag": ver.get("content_tag"), "unreadable_code": unreadable})
        return {"id": pid, "flags": flags}

    @staticmethod
    def _rank(pol, level_id):
        for lv in pol["levels"]:
            if lv["id"] == level_id:
                return lv["rank"]
        return -1

    # ------------------------------------------------------------------ results & queue
    def _policy_by_id(self, pid):
        r = self.db.execute("SELECT * FROM policy_version WHERE id=?", (pid,)).fetchone()
        return self._policy_dict(r) if r else None

    def proposal_view(self, row):
        p = dict(row)
        for k in ("rule_ids", "matched", "flags"):
            p[k] = _l(p[k], [])
        a = dict(self.db.execute("SELECT * FROM asset WHERE id=?", (p["asset_id"],)).fetchone())
        v = dict(self.db.execute("SELECT * FROM asset_version WHERE id=?", (p["asset_version_id"],)).fetchone())
        pol = self._policy_by_id(p["policy_version_id"])
        rules = {r["id"]: r for r in pol["rules"]}
        p["asset"] = a
        p["asset_version"] = {"version": v["version"], "content_tag": v["content_tag"], "content_hash": (v["content_hash"] or "")[:16],
                              "existing_label": v["existing_label"], "label_status": v["label_status"], "label_guid": v["label_guid"],
                              "label_detail": _l(v["label_detail"], {})}
        p["policy_version_no"] = pol["version_no"]
        p["clauses"] = [{"rule_id": rid, "sources": rules[rid]["sources"]} for rid in p["rule_ids"] if rid in rules]
        if p.get("flags") and "conflict" in p["flags"]:
            m_ids = [m["rule_id"] for m in p["matched"]]
            p["conflict_clauses"] = [{"rule_id": rid, "level_id": rules[rid]["level_id"], "sources": rules[rid]["sources"]} for rid in m_ids if rid in rules]
        p["decisions"] = [dict(d) for d in self.db.execute("SELECT * FROM review_decision WHERE proposal_id=? ORDER BY id", (p["id"],))]
        for d in p["decisions"]:
            d["snapshot"] = _l(d["snapshot"])
        p["applications"] = [dict(e) for e in self.db.execute("SELECT * FROM application_event WHERE proposal_id=? ORDER BY id", (p["id"],))]
        sim = self.db.execute("SELECT * FROM simulated_label_state WHERE asset_id=?", (a["id"],)).fetchone()
        p["simulated_label"] = dict(sim) if sim else None
        return p

    def results(self, scan_run_id=None, collection_id=None):
        if scan_run_id is None:
            q, args = "SELECT * FROM scan_run", []
            if collection_id:
                q += " WHERE collection_id=?"
                args.append(collection_id)
            r = self.db.execute(q + " ORDER BY id DESC LIMIT 1", args).fetchone()
            if not r:
                return {"scan_run": None, "proposals": []}
            scan_run_id = r["id"]
        run = dict(self.db.execute("SELECT * FROM scan_run WHERE id=?", (scan_run_id,)).fetchone())
        run["summary"] = _l(run["summary"], {})
        rows = self.db.execute("SELECT * FROM proposal WHERE scan_run_id=? ORDER BY id", (scan_run_id,)).fetchall()
        return {"scan_run": run, "proposals": [self.proposal_view(r) for r in rows]}

    def queue(self, filters=None):
        filters = filters or {}
        self.refresh_staleness()
        rows = self.db.execute("SELECT * FROM proposal WHERE status != 'superseded' ORDER BY id").fetchall()
        out = []
        for r in rows:
            p = self.proposal_view(r)
            lvl = filters.get("level")
            if lvl and p["proposed_level"] != lvl and (p["decisions"] and p["decisions"][-1].get("final_level")) != lvl:
                continue
            if filters.get("status") and p["status"] != filters["status"]:
                continue
            if filters.get("label_conflict") == "1" and "existing_label_conflict" not in p["flags"]:
                continue
            if filters.get("flag") and filters["flag"] not in p["flags"]:
                continue
            if filters.get("collection") and p["asset"]["collection_id"] != filters["collection"]:
                continue
            out.append(p)
        return out

    def _proposal(self, pid):
        r = self.db.execute("SELECT * FROM proposal WHERE id=?", (pid,)).fetchone()
        if not r:
            raise Invalid("unknown_proposal")
        return self.proposal_view(r)

    # ------------------------------------------------------------------ human review
    def decide(self, actor, pid, action, final_level=None, reason=""):
        reason = (reason or "").strip()
        if len(reason) > 500:
            raise Invalid("reason_too_long")
        with self.lock:
            self.refresh_staleness()
            p = self._proposal(pid)
            asset = p["asset"]
            if p["status"] == "pending":
                self.require(actor, "review.decide")
                if not self.can_review_asset(actor, asset):
                    raise Forbidden("not_authorized_for_collection")
            elif p["status"] == "escalated":
                self.require(actor, "review.resolve_escalation")
                if not self.can_review_asset(actor, asset, escalated=True):
                    raise Forbidden("not_authorized_for_collection")
                if action == "escalate":
                    raise Invalid("already_escalated")
            elif p["status"] == "stale":
                raise Invalid("stale_requires_rescan")
            else:
                raise Invalid(f"cannot_decide_{p['status']}")
            cur_pol = self.current_policy()
            if not cur_pol or cur_pol["id"] != p["policy_version_id"]:
                raise Invalid("policy_changed_rescan_required")
            pol = self._policy_by_id(p["policy_version_id"])
            level_ids = {lv["id"] for lv in pol["levels"]}
            if action == "confirm":
                if not p["proposed_level"]:
                    raise Invalid("nothing_to_confirm_choose_level")
                if set(p["flags"]) & FLAGS_REQUIRING_REASON and not reason:
                    raise Invalid("reason_required_for_flagged_item")
                final = p["proposed_level"]
            elif action == "change":
                if final_level not in level_ids:
                    raise Invalid("unknown_level")
                if final_level == p["proposed_level"]:
                    raise Invalid("use_confirm_for_same_level")
                if not reason:
                    raise Invalid("reason_required")
                final = final_level
            elif action == "escalate":
                if not reason:
                    raise Invalid("reason_required")
                final = None
            else:
                raise Invalid("unknown_action")
            snapshot = {"content_hash": p["asset_version"]["content_hash"], "version": p["asset_version"]["version"],
                        "content_tag": p["asset_version"]["content_tag"], "existing_label": p["asset_version"]["existing_label"],
                        "label_status": p["asset_version"]["label_status"], "label_guid": p["asset_version"]["label_guid"],
                        "policy_version_id": p["policy_version_id"]}
            did = self.db.execute("INSERT INTO review_decision (proposal_id,reviewer_id,reviewer_role,action,final_level,reason,snapshot,created_at) VALUES (?,?,?,?,?,?,?,?)",
                                  (pid, actor["id"], actor["role"], action, final, reason, _j(snapshot), now())).lastrowid
            new_status = "escalated" if action == "escalate" else "approved"
            self.db.execute("UPDATE proposal SET status=? WHERE id=?", (new_status, pid))
            ver = {"version": p["asset_version"]["version"], "content_hash": p["asset_version"]["content_hash"]}
            self.audit("review_" + action, actor, asset, ver, policy_version=p["policy_version_no"], proposed_label=p["proposed_level"],
                       reviewer_action=action, reason=reason or None, final_label=final, outcome=new_status,
                       details={"proposal": pid, "decision": did})
            if action != "escalate":
                # The approved label is its own event, separate from any (simulated) application.
                self.audit("label_approved", actor, asset, ver, policy_version=p["policy_version_no"], proposed_label=p["proposed_level"],
                           reviewer_action=action, final_label=final, outcome="awaiting_application", details={"proposal": pid, "decision": did})
        return self._proposal(pid)

    # ------------------------------------------------------------------ staleness
    def _staleness_reasons(self, p, decision, con=None):
        snap = decision["snapshot"]
        reasons = []
        try:
            con = con or self.connector(p["asset"]["collection_id"])
            ext_id = p["asset"]["external_id"]
            cur = con.item_version(ext_id)
            if (cur["content_hash"] or "")[:16] != (snap["content_hash"] or "")[:16]:
                reasons.append("content_changed")
            lab = self.resolve_label(con.read_label(ext_id), record=False)
            if (lab["status"], lab.get("label_id"), lab["level_id"]) != (snap.get("label_status", lab["status"]), snap.get("label_guid"), snap["existing_label"]):
                reasons.append("existing_label_changed")
            if snap.get("version") and cur.get("version") != snap["version"] and not reasons:
                reasons.append("item_version_changed")
        except AccessDenied:
            reasons.append("access_revoked")
        except (FileNotFoundError, KeyError, SourceError):
            reasons.append("item_missing")
        cur_pol = self.current_policy()
        if not cur_pol or cur_pol["id"] != snap["policy_version_id"]:
            reasons.append("policy_version_changed")
        return reasons

    def refresh_staleness(self):
        """Mark approved/escalated decisions stale when content, existing label or policy version changed."""
        with self.lock:
            rows = self.db.execute("SELECT * FROM proposal WHERE status IN ('approved','escalated')").fetchall()
            cons = {}
            changed = []
            for r in rows:
                p = self.proposal_view(r)
                active = [d for d in p["decisions"] if d["state"] == "active"]
                if not active:
                    continue
                cid = p["asset"]["collection_id"]
                if cid not in cons:
                    cons[cid] = self.connector(cid)
                reasons = self._staleness_reasons(p, active[-1], cons[cid])
                if reasons:
                    self._mark_stale(p, active[-1], reasons)
                    changed.append({"proposal": p["id"], "reasons": reasons})
            return changed

    def _mark_stale(self, p, decision, reasons):
        self.db.execute("UPDATE proposal SET status='stale' WHERE id=?", (p["id"],))
        self.db.execute("UPDATE review_decision SET state='stale' WHERE id=?", (decision["id"],))
        self.audit("decision_marked_stale", None, p["asset"], {"version": p["asset_version"]["version"], "content_hash": p["asset_version"]["content_hash"]},
                   policy_version=p["policy_version_no"], proposed_label=p["proposed_level"], final_label=decision["final_level"],
                   outcome="fresh_review_required", details={"proposal": p["id"], "decision": decision["id"], "reasons": reasons})

    # ------------------------------------------------------------------ simulated application
    def apply(self, actor, pid):
        """Simulate label application. Changes only `simulated_label_state`; sources are untouched."""
        with self.lock:
            p = self._proposal(pid)
            asset = p["asset"]
            ver = {"version": p["asset_version"]["version"], "content_hash": p["asset_version"]["content_hash"]}

            def block(code, exc=Invalid):
                self.db.execute("INSERT INTO application_event (proposal_id,decision_id,asset_id,level_id,outcome,block_reason,actor_id,created_at) VALUES (?,?,?,?,?,?,?,?)",
                                (pid, active[-1]["id"] if active else None, asset["id"], None, "blocked", code, actor["id"], now()))
                self.audit("label_application_blocked", actor, asset, ver, policy_version=p["policy_version_no"],
                           proposed_label=p["proposed_level"], outcome="blocked", details={"proposal": pid, "block_reason": code})
                raise exc("apply_blocked:" + code)

            active = [d for d in p["decisions"] if d["state"] == "active"]
            if not actor["active"] or "label.apply" not in ROLE_PERMS.get(actor["role"], set()) \
                    or not self.can_review_asset(actor, asset, escalated=(actor["role"] == "owner")):
                block("actor_not_authorized", Forbidden)
            if p["status"] == "applied":
                raise Invalid("already_applied")
            if p["status"] == "pending":
                block("pending_review")
            if p["status"] == "escalated":
                block("escalated_awaiting_owner")
            if p["status"] in ("stale", "superseded"):
                block("stale_decision")
            if not active or active[-1]["action"] == "escalate" or not active[-1]["final_level"]:
                block("no_approved_decision")
            decision = active[-1]
            reasons = self._staleness_reasons(p, decision)
            if reasons:
                self._mark_stale(p, decision, reasons)
                block("stale_decision:" + "+".join(reasons))
            reviewer = self.person(decision["reviewer_id"])
            escalated_path = decision["reviewer_role"] == "owner"
            if not self.can_review_asset(reviewer, asset, escalated=escalated_path):
                block("decision_by_unauthorized_reviewer")
            ts = now()
            self.db.execute("INSERT OR REPLACE INTO simulated_label_state (asset_id,level_id,decision_id,asset_version_id,applied_at) VALUES (?,?,?,?,?)",
                            (asset["id"], decision["final_level"], decision["id"], p["asset_version_id"], ts))
            self.db.execute("INSERT INTO application_event (proposal_id,decision_id,asset_id,level_id,outcome,block_reason,actor_id,created_at) VALUES (?,?,?,?,?,?,?,?)",
                            (pid, decision["id"], asset["id"], decision["final_level"], "simulated_applied", None, actor["id"], ts))
            self.db.execute("UPDATE proposal SET status='applied' WHERE id=?", (pid,))
            self.audit("label_application_simulated", actor, asset, ver, policy_version=p["policy_version_no"], proposed_label=p["proposed_level"],
                       reviewer_action=decision["action"], final_label=decision["final_level"], outcome="simulated_success",
                       details={"proposal": pid, "decision": decision["id"], "source_modified": False, "connector_write": False})
        return self._proposal(pid)

    def simulated_labels(self):
        return [dict(r) for r in self.db.execute(
            "SELECT s.*, a.name FROM simulated_label_state s JOIN asset a ON a.id=s.asset_id ORDER BY applied_at")]

    # ------------------------------------------------------------------ demo controls
    def simulate_external_edit(self, actor, cid, external_id):
        self.require(actor, "demo.control")
        con = self.connector(cid)
        if not isinstance(con, MockGraphConnector):
            raise Invalid("only_mock_connector_supports_simulated_edits")
        state = con.simulate_external_edit(external_id)
        with self.lock:
            self.db.execute("INSERT OR REPLACE INTO connector_state (collection_id,state) VALUES (?,?)", (cid, _j(state)))
            aid = self._asset_id(cid, external_id)
            self.audit("demo_external_edit_simulated", actor, details={"collection": cid, "asset": aid, "note": "mock service state only; no file modified"})
        return self.refresh_staleness()

    def system_info(self):
        pol = self.current_policy()
        return {
            "engine": self.engine.describe(),
            "engine_available": (self.engine.available() if hasattr(self.engine, "available") else True),
            "mode": "simulation",
            "connectors": "read-only (local folder + mock Microsoft Graph); label application is simulated",
            "policy_version": pol["version_no"] if pol else None,
            "data_provenance": {
                "policy_rules": "rules-based extractor + administrator edits",
                "proposals": self.engine.describe()["label"],
                "documents_and_identities": "seeded fictional demo data",
                "existing_labels": "seeded in mock SharePoint manifest / local sidecar file",
            },
        }
