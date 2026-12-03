"""SQLite schema. Records are designed to be reused by later governance modules:

  asset / asset_version      -> data inventory
  asset.owner_id/steward_id, collection.owner_id -> ownership assignments
  policy_version (levels, rules, flags)           -> policy exceptions & quality checks can reference rule ids
  review_decision / audit_event                   -> generic decision + evidence trail

Proposals, existing labels (asset_version.existing_label), review decisions and simulated
application state are stored in separate tables so a scan can never be mistaken for a decision.
"""
import sqlite3

SCHEMA = """
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS person (
  id TEXT PRIMARY KEY, display_name TEXT NOT NULL, display_name_ar TEXT, email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','champion','steward','owner','auditor')),
  scopes TEXT NOT NULL DEFAULT '[]', active INTEGER NOT NULL DEFAULT 1, entra_oid TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS policy_version (
  id INTEGER PRIMARY KEY, version_no INTEGER, status TEXT NOT NULL CHECK (status IN ('draft','approved','superseded')),
  title TEXT, sources TEXT NOT NULL, levels TEXT NOT NULL, rules TEXT NOT NULL, flags TEXT NOT NULL,
  rules_hash TEXT, created_by TEXT, created_at TEXT, approved_by TEXT, approved_at TEXT, approval_note TEXT);
CREATE TABLE IF NOT EXISTS collection (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, connector_kind TEXT NOT NULL, config TEXT NOT NULL,
  owner_id TEXT REFERENCES person(id), steward_id TEXT REFERENCES person(id));
CREATE TABLE IF NOT EXISTS connector_state (collection_id TEXT PRIMARY KEY REFERENCES collection(id), state TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS asset (
  id TEXT PRIMARY KEY, collection_id TEXT NOT NULL REFERENCES collection(id), external_id TEXT NOT NULL,
  name TEXT NOT NULL, path TEXT, language TEXT, owner_id TEXT, steward_id TEXT, first_seen TEXT, last_seen TEXT,
  UNIQUE (collection_id, external_id));
CREATE TABLE IF NOT EXISTS asset_version (
  id INTEGER PRIMARY KEY, asset_id TEXT NOT NULL REFERENCES asset(id), version TEXT, content_tag TEXT, content_hash TEXT,
  existing_label TEXT, label_status TEXT, label_guid TEXT, label_detail TEXT, observed_at TEXT);
CREATE TABLE IF NOT EXISTS label_mapping (
  label_guid TEXT PRIMARY KEY, level_id TEXT, status TEXT NOT NULL CHECK (status IN ('mapped','pending','rejected')),
  display_name TEXT, source TEXT, first_seen TEXT, updated_by TEXT, updated_at TEXT, note TEXT);
CREATE TABLE IF NOT EXISTS scan_run (
  id INTEGER PRIMARY KEY, collection_id TEXT NOT NULL, policy_version_id INTEGER NOT NULL, engine TEXT,
  started_by TEXT, started_at TEXT, finished_at TEXT, item_count INTEGER, summary TEXT);
CREATE TABLE IF NOT EXISTS proposal (
  id INTEGER PRIMARY KEY, scan_run_id INTEGER NOT NULL REFERENCES scan_run(id), asset_id TEXT NOT NULL REFERENCES asset(id),
  asset_version_id INTEGER NOT NULL REFERENCES asset_version(id), policy_version_id INTEGER NOT NULL,
  proposed_level TEXT, rule_ids TEXT NOT NULL, matched TEXT NOT NULL, flags TEXT NOT NULL, reason_code TEXT,
  method TEXT, unreadable_code TEXT, created_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending','escalated','approved','applied','stale','superseded')));
CREATE TABLE IF NOT EXISTS review_decision (
  id INTEGER PRIMARY KEY, proposal_id INTEGER NOT NULL REFERENCES proposal(id), reviewer_id TEXT NOT NULL,
  reviewer_role TEXT NOT NULL, action TEXT NOT NULL CHECK (action IN ('confirm','change','escalate')),
  final_level TEXT, reason TEXT, snapshot TEXT NOT NULL, created_at TEXT,
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active','stale','superseded')));
CREATE TABLE IF NOT EXISTS application_event (
  id INTEGER PRIMARY KEY, proposal_id INTEGER NOT NULL, decision_id INTEGER, asset_id TEXT NOT NULL,
  level_id TEXT, outcome TEXT NOT NULL, block_reason TEXT, actor_id TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS simulated_label_state (
  asset_id TEXT PRIMARY KEY REFERENCES asset(id), level_id TEXT NOT NULL, decision_id INTEGER NOT NULL,
  asset_version_id INTEGER NOT NULL, applied_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_event (
  id INTEGER PRIMARY KEY, ts TEXT NOT NULL, event_type TEXT NOT NULL, actor_id TEXT, actor_role TEXT,
  asset_id TEXT, asset_name TEXT, asset_version TEXT, content_hash TEXT, policy_version INTEGER,
  proposed_label TEXT, reviewer_action TEXT, reason TEXT, final_label TEXT, outcome TEXT, details TEXT,
  prev_hash TEXT, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS setting (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_event BEGIN SELECT RAISE(ABORT, 'audit log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_event BEGIN SELECT RAISE(ABORT, 'audit log is append-only'); END;
"""


def connect(path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn
