# Architecture decisions and implementation plan

Date: 2026-12-01. These decisions were taken as reasonable, reversible defaults. Each one states what would change it.

## Implementation plan (one plan, one project)

| Workstream | Deliverable in this build |
|---|---|
| Product design | Five screens (Policy Setup, Classification Results, Review Queue, Audit Log, Demo Walkthrough). Role-based demo identities. Bilingual EN/AR UI with RTL. |
| Data governance | Policy → rules with clause traceability. Versioned policy. Every class needs human confirmation. Escalation to the Data Owner. Records reusable by later modules. |
| Microsoft 365 architecture | `Connector` boundary. `MockGraphConnector` shaped on Graph `driveItem` and `extractSensitivityLabels`. Label-GUID → level mapping. Implementation guide and update register. |
| Local AI | `InferenceEngine` interface. Deterministic `RulesEngine` by default. Optional loopback-only `LocalModelEngine` whose answers are checked against the rules. |
| Privacy engineering | Loopback-only server. No external assets (CSP). Content never persisted or logged. Hash-chained append-only audit. Offline verification command. |
| Software development | Python standard library only. SQLite. Vanilla JS. |
| QA | 45 unit and integration tests, a headless browser run, offline checks, and a scripted demo. |

## Decisions

| # | Decision | Why | Revisit if |
|---|---|---|---|
| D1 | **Python standard library only** (http.server, sqlite3, zipfile), no pip installs | The most straightforward native Windows setup. Nothing to download after Python. Works offline. Small attack surface. | A production service is built. Use a real framework (FastAPI/ASP.NET), a WSGI/ASGI server and a managed database there. |
| D2 | **Vanilla JS UI, no build step, no CDN** | Offline by construction. Allows a strict CSP. No supply-chain exposure. | The UI grows to need components. Bundle locally, still with no CDN. |
| D3 | **Rules baseline is the default inference.** The model is optional and only adds review flags. | Runs on any PC. Deterministic, explainable, clause-traceable. A model must not be able to lower scrutiny. | A validated local model proves useful on real fictional/test corpora. It can then *suggest* rules and indicators, still subject to approval. |
| D4 | **Extraction is rules-based** (numbered clauses, quoted phrases, level names, vague words, overlap detection) | Works for structured written policies in both languages without a model. The administrator edits the output anyway. | Customer policies are unstructured prose. Add model-assisted extraction that still goes through the same review and approval gate. |
| D5 | **Bilingual merge by clause number** (§3.1 EN + §3.1 AR → one rule) | The organization's two official texts are treated as one policy. Mismatches between translations surface as conflicts. | Policies number clauses differently per language. Add a manual clause-pairing UI. |
| D6 | **Most-sensitive-wins for multiple matches**, unless the administrator routed that conflict to review or preferred a rule | A conservative default that is explicit in the UI reason ("several rules matched…"). | The customer's policy defines a different precedence. That becomes a resolution option. |
| D7 | **No-match is "ambiguous", never low.** The default clause gives only a starting point plus a review flag. | Required: never silently treat a file as low sensitivity. | No change expected. |
| D8 | **Proposals, existing labels, decisions and application state live in separate tables** | A scan cannot be mistaken for a decision, and a decision cannot be mistaken for an application. | — |
| D9 | **Staleness = content hash/eTag, existing label or policy version changed.** Checked on queue load, on "Check for changes" and again at apply time. A stale decision needs a rescan and a fresh review. | Required. Re-checking at apply time closes the race between review and apply. | Graph eTag semantics differ from expectations (guide test). Then use cTag for content and eTag for metadata. |
| D10 | **Apply re-checks authorization of both the actor and the original reviewer** | A decision by someone whose access was later revoked cannot be applied. | — |
| D11 | **Reasons are required** for change, escalation and confirming any flagged item. Max 500 characters, with a UI hint not to paste content. | Accountability without capturing document text. | Customers want structured reason codes. Add a picklist plus optional text. |
| D12 | **Audit stores identifiers, versions, a 16-hex content-hash prefix, labels, actions and reasons. Never content, extracted text, prompts or policy text.** SQLite triggers block UPDATE and DELETE, and a SHA-256 chain detects tampering with the file. | Privacy, plus evidential value. | Production: ship events to the customer's SIEM or immutable storage. Keep the same field contract. |
| D13 | **Demo identity via a header** and a server-side permission matrix | Lets one person play every role offline. The UI and README state clearly that this is not authentication. | Pilot: Entra ID (see README §7). |
| D14 | **Mock connector state (version pointer) is stored in the app DB** | "Changed after approval" can be demonstrated without modifying any source file. | — |
| D15 | **Package location `classification-companion/`** in the existing GreenTrust repository, independent of the Next.js/Supabase site | Keeps the offline simulation free of cloud dependencies while sitting with the GreenTrust product. | The product gets its own repository. |

## Reusable records → roadmap modules

| Record | Classification use today | Future module |
|---|---|---|
| `asset`, `asset_version` (id, collection, external id, language, content hash, version, existing label, first/last seen) | Files proposed and reviewed | **Data inventory.** The same rows, with more connectors (Fabric items and tables would be different asset kinds, with catalog classifications kept separate from sensitivity labels). |
| `collection.owner_id/steward_id`, `asset.owner_id/steward_id`, `person.scopes` | Who may review and resolve | **Ownership assignments.** Assign and attest owners and stewards per asset or collection, with expiry and access reviews. |
| `policy_version` (levels, rules with clause refs, flags + resolutions, rules hash) | Rule source of truth | **Policy exceptions.** An exception references `policy_version` + `rule_id` + `asset_id`, has an expiry and an approver. **Quality checks** reference rule ids the same way. |
| `review_decision` (action, reason, snapshot) and `audit_event` | Human confirmation and evidence | Generic decision and evidence trail for exceptions, ownership attestations and quality-issue sign-off |

These modules are on the roadmap only. No tables exist for them yet, by design.

## Known limitations of the simulation

- Extraction expects numbered clauses. Indicator matching is phrase-based: no stemming beyond Arabic prefix stripping, no negation handling and no OCR.
- `.pdf`, images and other formats go to review as unreadable.
- Single-process SQLite is fine for a demo, not for multi-user production.
- The local model path was tested against a stub server only.
- The Microsoft guide was researched from search-engine excerpts of official pages. The full pages were not reachable from the build environment, so re-verify before relying on it (see the register, §4).
