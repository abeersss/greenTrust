# Validation Report — Purview labels on SharePoint Online under an approved access boundary

**Date:** 2026-12-03 · **Build:** branch `claude/data-classification-companion-7va9tz`, session 1 = commit `f29308b`, session 2 = the commit that adds §7 · **Evidence folder:** `evidence/2026-12-03/`

> **Session 2 update:** see **§7** (nested-folder scanning, browser sign-in, platform pilot rehearsal, concurrency fix, admin handoff). The live tenant checks are still **Blocked**.

**Scope note.** The task refers to "ACIG" and a "GADC research paper". Neither name nor any such paper exists in this repository. This report covers the GreenTrust Classification Companion (`classification-companion/`). The "GADC level" in the task is the approved classification level in the app's policy (`public`, `internal`, `confidential`, `board_restricted` in the fictional sample policy).

**Provenance labels used below**
| Label | Meaning |
|---|---|
| **LIVE** | Ran against a real Microsoft service or the real configured model. |
| **LOCAL** | Ran the real code on this machine with real files, a real database and a real HTTP server, with no Microsoft service involved. |
| **SIMULATED** | Ran against `tests/fake_graph.py`, a loopback HTTP server that reproduces documented Graph v1.0 shapes. Its tokens are locally signed or unsigned. It is not Microsoft. |
| **MOCK** | Used `MockGraphConnector` and the manifest fixture `sample_data/mock_sharepoint/library_manifest.json`, with no HTTP. |

**Nothing in this report was run against a Microsoft 365 tenant.** No tenant, app registration or credentials were available, and `graph.microsoft.com` / `login.microsoftonline.com` were not reachable from this environment. No tenant-wide permission, production consent or production data was used.

---

## 1. Workflow trace (what the code actually does)

| Step | Implementation | Microsoft endpoint / scope | Config |
|---|---|---|---|
| 1a. User sign-in (UI) | **Not implemented.** The bundled web UI has no MSAL sign-in. In `--auth demo` (the default), the user is chosen from a list and sent as `X-Demo-User`, which is **not authentication**. | — | — |
| 1b. API authorization | `gtcc/auth.py` `EntraValidator` (with `--auth entra`). Every `/api/*` call needs `Authorization: Bearer`. The validator checks the RS256 signature against tenant JWKS, plus `iss` ∈ {`login.microsoftonline.com/{tid}/v2.0`, `sts.windows.net/{tid}/`}, `tid`, `aud`, `exp` and `nbf`. It requires exactly one app role (`GTCC.Admin/Champion/Steward/Owner/Auditor`). The user must also be provisioned as `person.entra_oid`. Collection scope and role permissions are enforced again in `service.py`. | JWKS `https://login.microsoftonline.com/{tid}/discovery/v2.0/keys` | `serve --auth entra --tenant-id … --audience …` |
| 2. App → SharePoint | `gtcc/graph.py` `GraphConnector`. It is read-only and has no write method; `apply_label` raises `ReadOnlyViolation`. It is non-recursive (library root only). It is registered with `python -m gtcc add-graph-collection --config <json>`. | Client credentials: `POST /{tid}/oauth2/v2.0/token`, scope `https://graph.microsoft.com/.default`. Then `GET /drives/{d}/root/children` (+`@odata.nextLink`), `GET /drives/{d}/items/{id}`, `GET …/content`. | `tenant_id, client_id, site_id, drive_id, credential{type: secret_env\|certificate}`. Secrets are **not stored**: they are read from an env var or a certificate at scan time, and a config containing a secret is rejected. |
| 3. Label retrieval | `GraphConnector.read_label` returns a neutral `label_result`. The statuses `labeled / unlabeled / unsupported / extraction_failed / access_denied / foreign_label_only / error` are all different from one another. | `POST /drives/{d}/items/{id}/extractSensitivityLabels` (v1.0). It is only called for extensions on Microsoft's supported list. | `pdf_labels_enabled` (only if the tenant ran `Set-SPOTenant -EnableSensitivityLabelforPDF $true`) |
| 4. Mapping | `service.resolve_label`. The label GUID is looked up in the customer-owned `label_mapping` table. An unknown GUID becomes `unmapped`, gets a `pending` row and a `label_mapping_pending` audit event, and the proposal is flagged `label_unmapped`. An admin resolves it in the UI (Policy Setup → Sensitivity label mapping) or with `POST /api/label-mappings/{guid}`; that writes a `label_mapping_resolved` audit event. | — | Seeded from the customer mapping (`customerLabelMapping`) |
| 5. Local classification | `RulesEngine` (deterministic) or `LocalModelEngine` (Ollama on 127.0.0.1 only; non-loopback is refused). Model answers are cross-checked against the approved rules, and any disagreement goes to human review. | none | `--engine local-model --model … --model-url http://127.0.0.1:11434` |
| 6. Decision and audit | Human confirm/change/escalate. The decision is tied to a snapshot of `content_hash`, `eTag`, `cTag`, label status/GUID and policy version. Before apply, `_staleness_reasons` re-reads the item. Apply is **simulated only**; there is no write-back. The audit log is append-only with a SHA-256 hash chain. | `GET /drives/{d}/items/{id}` (+content) for the re-check | — |

**Graph calls the code can make (complete list):** the six requests in `gtcc/graph.py` header (two GET probes, list children, get item, get content, POST extractSensitivityLabels) plus the token request. No `PUT/PATCH/DELETE`, no `assignSensitivityLabel`, no `/users`, no `/security/*`. Verified by `test_graph_collection_scan_and_no_secret_in_db`. Every method seen by the fake server was GET or POST, and every POST was to `extractSensitivityLabels` or the token endpoint.

## 2. Provenance of test results

Before this session, every test was **MOCK** or **LOCAL**. None was **LIVE**. Current suite: **64 tests, all passing** (`evidence/2026-12-03/unittest_run.txt`).

| Test module | # | Provenance | What it shows |
|---|---|---|---|
| `test_policy.py` | 14 | LOCAL | Policy → rules extraction (AR/EN), approval workflow |
| `test_workflow.py` | 25 | MOCK + LOCAL | Scan/review/apply/staleness/audit over the 18-item mock library |
| `test_server_engine.py` | 6 | LOCAL | HTTP API, CSP, loopback-only model guard, offline scan. The model behaviour test uses a **stub** model server (`_FakeOllama`), so it cannot close the model item. |
| `test_labels_graph.py` | 13 | MOCK (4 classes) + **SIMULATED** (`TestGraphConnectorSimulated`, `TestGraphCollection`) | Label outcomes, mapping, revision staleness, Graph paging/403/423/429 |
| `test_auth.py` | 3 | **SIMULATED** issuer (locally generated RSA key; real RS256 verification) | Backend token validation and role enforcement |
| `test_tenant_probe.py` | 3 | **SIMULATED** | The boundary probe detects a leak and refuses tenant-wide tokens |
| `tools/model_eval.py` run | 16 docs | **LIVE (local model)** | Real `qwen2.5:3b-instruct` via Ollama, not mocked |

## 3. Microsoft documentation re-verification (2026-12-03)

Method: every full page was fetched from `learn.microsoft.com` through this environment's proxy and read as text. Per-URL metadata (HTTP status, final URL, `ms.date`, title) is in `evidence/2026-12-03/doc_verification.json` (67 URLs). The previous review (2026-12-01) relied on search excerpts only; this one replaces those with full-page reads.

| Topic | Page (ms.date) | API version | Finding 2026-12-03 | Effect |
|---|---|---|---|---|
| extractSensitivityLabels | driveitem-extractsensitivitylabels (2024-04-04) | v1.0 | Application least privileged: **Files.Read.All**; higher: Files.ReadWrite.All, Sites.Read.All, Sites.ReadWrite.All. **No `*.Selected` scope listed.** Response `{"value":{"labels":[{sensitivityLabelId, assignmentMethod, tenantId}]}}`. 423 codes: `fileDoubleKeyEncrypted`, `fileDecryptionNotSupported`, **`fileDecryptionDeferred` (new to us)**. `assignmentMethod`: standard / privileged / auto. Not supported for SharePoint Embedded. | **Label retrieval under Selected scopes is undocumented.** It is a tenant test (H1), not a doc question. Note that list-children and get-content *also* list only Files.Read.All-class scopes, although Selected scopes do work for them per the Selected overview, so the omission is not conclusive. `fileDecryptionDeferred` was added to `EXTRACTION_ERROR_CODES`. The mock and fake shapes now match the documented shape. |
| Selected permissions | permissions-selected-overview (2024-11-07) | v1.0 | Scopes: Sites.Selected, Lists.SelectedOperations.Selected, ListItems.SelectedOperations.Selected, Files.SelectedOperations.Selected. Access needs consent + a resource grant + a token with the scope. Grant roles: **read, write, owner, fullcontrol**. List/item grants break inheritance. | Resolves H3 (role is `owner`; `manage` was only in the 2022 blog). The pilot uses `read`. |
| Site grant | site-post-permissions (2024-04-04) | v1.0 | Caller needs **Sites.FullControl.All**. Uses `grantedToIdentitiesV2`. | Grant is made by an admin tool, never by this app. |
| List grant | list-post-permissions (**2026-06-05**) | **v1.0** | Least privileged for the caller: Sites.ReadWrite.All (granting tool). | **Resolves the "beta only" concern.** Guide E.3 now uses v1.0. |
| Drive / list get | drive-get (2017), list-get (2024-04-04) | v1.0 | drive-get: application "Not supported" in the table; list-get: Sites.Read.All. | Probe uses `/drives/{d}/root/children`, not `GET /drives/{d}`, as the decisive call. |
| Permission GUIDs | permissions-reference (2026-12-02) | — | Sites.Selected app `883ea226-0bf2-4a8f-9f9d-92c9162a727d`; Lists.SelectedOperations.Selected app `23c5a9bd-d900-4ecf-be26-a0689755d9e5`; Files.Read.All app `01d4889c-1287-42c6-ac1f-5d1e02578ef6`. All need admin consent. | Use these to check the token's `roles` claim. |
| Label list | security-informationprotection-list-sensitivitylabels | **beta only** (v1.0 request redirects to beta) | — | Resolves H13: keep the `Get-Label` export for the mapping table. |
| Labels in SPO/ODB | sensitivity-labels-sharepoint-onedrive-files (2026-12-01) | — | Supported types: Word .doc .docx .docm .dot .dotx .dotm; Excel .xls .xlt .xla .xlc .xlm .xlw .xlsx .xltx .xlsm .xltm .xlam .xlsb; PowerPoint .ppt .pot .pps .ppa .pptx .ppsx .ppsxm .potx .ppam .pptm .potm .ppsm. PDF needs `Set-SPOTenant -EnableSensitivityLabelforPDF $true`. | Resolves H5 (doc part). This list is coded as `LABEL_EXTENSIONS`; other types → `unsupported`, no call. |
| DKE | double-key-encryption (2026-10-27) | — | SharePoint/OneDrive can't process DKE-encrypted files. | DKE → `extraction_failed` / content `unreadable`, never "unlabeled". |
| assignSensitivityLabel | driveitem-assignsensitivitylabel (2026-04-09) | v1.0 | 202 Accepted, empty body, **`Location` header to a monitor URL**. Metered and protected. | Resolves H11 (doc part). Out of scope: **any label write-back requires separate validation and authorization.** |
| Auto-labeling | apply-sensitivity-label-automatically (2026-12-01) | — | Replace-label and label-removal options exist. | H10 is a tenant check. |
| Throttling | graph/throttling (2025-01-14); SharePoint how-to-avoid-getting-throttled (2025-10-02) | — | Honour `Retry-After`; else exponential backoff. SharePoint: 429/503, decorate User-Agent. | Implemented (429/503/504, `Retry-After` seconds or HTTP-date, UA `ISV\|GreenTrust\|GTCC/0.2`). |
| Client credentials / certs / app roles / claims | v2-oauth2-client-creds-grant-flow (2026-01-30), certificate-credentials (2025-01-04), howto-add-app-roles-in-apps (2026-09-25), access-token-claims-reference (2023-05-26) | v2.0 | App-only tokens carry `roles`; certificate assertion supported; user app roles appear in the `roles` claim. | Matches `auth.py` and the probe. |
| Graph changelog | developer.microsoft.com/en-us/graph/changelog/rss | — | **Reachable** (HTTP 200). | Register item 8 resolved; RSS URL confirmed. |
| Purview → OneLake catalog post | techcommunity (HTTP 200) | — | Page renders client-side; dates and scope **not readable**. | Stays UNVERIFIED. |
| devblogs.microsoft.com | — | — | **Blocked** in this environment (proxy 403). | 2022/2024 Sites.Selected posts not re-read; superseded by the Learn overview. |

## 4. Check register

Columns: ID · check · environment · steps · expected · actual · evidence · **status** (Pass / Fail / Blocked) · provenance.

### 4.1 Access boundary (Step 3)

| ID | Check | Env | Steps | Expected | Actual | Evidence | Status | Prov. |
|---|---|---|---|---|---|---|---|---|
| B1 | Sites.Selected read grant on one site: approved library readable; other site denied | Test tenant | `tools/tenant_probe.py --grant site` | approved list/content 200; other site and its drive 403 | Not run | — | **Blocked** (D1–D4) | — |
| B2 | Lists.SelectedOperations.Selected read grant on one library: approved 200; **sibling library 403**; other site 403 | Test tenant | `tools/tenant_probe.py --grant list` | as stated | Not run | — | **Blocked** (D1–D4) | — |
| B3 | Token claims show only the selected scope (no tenant-wide roles) | Test tenant | probe decodes `roles`, `tid`, `appid`, `aud` (signature dropped) | `roles` = one of the two Selected scopes | Not run | — | **Blocked** | — |
| B4 | Probe logic: site-grant expectations, list-grant expectations, leak detection, tenant-wide refusal | Container, fake Graph | `--self-test --grant site\|list`; `tests/test_tenant_probe.py` | both pass; injected sibling leak → `fail` on 3 rows; `Files.Read.All` in token → aborted | as expected | `tenant_probe_selftest_{site,list}.json`, `unittest_run.txt` | **Pass** | SIMULATED |
| B5 | Connector denies sibling library and other site and records request-id | Container | `test_boundary_sibling_library_and_other_site_denied` | `AccessDenied` (403) with request-id | as expected | `unittest_run.txt` | **Pass** | SIMULATED |

### 4.2 Labels, encryption, revisions (Step 4)

| ID | Check | Env | Expected | Actual | Evidence | Status | Prov. |
|---|---|---|---|---|---|---|---|
| L1 | extractSensitivityLabels works **under the same Selected boundary** (label retrieval separate from file access) | Test tenant | 200 + expected GUID under B1/B2 grants | Not run. Docs list only Files.Read.All-class scopes. | doc_verification.json | **Blocked** (D1–D5) | — |
| L2 | Labeled, unencrypted file → `labeled` + GUID + `assignmentMethod` | Container | `labeled` | as expected | test_labels_graph `test_distinct_outcomes`, `test_list_follows_paging_and_labels` | **Pass** | MOCK + SIMULATED |
| L3 | No label → `unlabeled` | Container | `unlabeled` | as expected | same | **Pass** | MOCK + SIMULATED |
| L4 | Supported encryption (label readable, content encrypted) → label kept, content `unreadable`, no proposed level | Container | `labeled` + flag `unreadable` | as expected (`q4_forecast_protected.docx`) | demo output; `test_distinct_outcomes` | **Pass** | MOCK |
| L5 | DKE → 423 `fileDoubleKeyEncrypted` → `extraction_failed`, flag `label_unavailable` | Container | not `unlabeled` | as expected (`merger_model_dke.xlsx`) | `test_none_of_the_failure_cases_reads_as_unlabeled`; SIMULATED 423 test | **Pass** | MOCK + SIMULATED |
| L6 | Access denied (403) ≠ unlabeled → `access_denied` | Container | flag `access_denied` | as expected (`hr_case_restricted.docx`) | same | **Pass** | MOCK + SIMULATED |
| L7 | Unsupported type (.txt, PDF without tenant setting) → `unsupported`, **no Graph call** | Container | no extract call logged | as expected | `test_list_follows_paging_and_labels` (fake server log) | **Pass** | SIMULATED |
| L8 | Label from another tenant only → `foreign_label_only` (≠ unlabeled) | Container | flag `label_unavailable` | as expected | `test_documented_shape_and_tenant_filter` | **Pass** | MOCK |
| L9 | Mapping: GUID → level; unmapped GUID → pending + human resolution, audited | Container + browser | pending row, `label_unmapped` flag, admin maps via UI/API, `label_mapping_resolved` audited | as expected; also run in Chromium (Policy Setup panel, no console errors) | `test_unmapped_label_is_queued_and_human_resolvable`; `ui_policy_mapping.png` | **Pass** | MOCK + LOCAL |
| L10 | Version tag recorded (content hash, eTag, cTag, label GUID/status, policy version) | Container | in `asset_version` and decision snapshot | as expected | `test_revision_identifiers_recorded` | **Pass** | MOCK |
| L11 | **Label change without content change invalidates the decision** | Container | eTag changes, cTag doesn't → `stale` (`existing_label_changed`, `item_version_changed`) | as expected | `test_label_change_without_content_change_invalidates_decision` | **Pass** | MOCK |
| L12 | Content edit invalidates decision | Container | `stale` (`content_changed`) | as expected | `test_content_change_after_approval_makes_decision_stale` | **Pass** | MOCK |
| L13 | Real eTag/cTag semantics on SharePoint (label-only change vs edit) | Test tenant | eTag changes on label change; cTag changes only on content | Not run | — | **Blocked** (D1–D4, D6) | — |
| L14 | Real response shape matches fixture | Test tenant | same keys as `parse_extract_response` expects | Not run (doc shape matches) | doc_verification.json | **Blocked** | — |
| L15 | Label write-back | — | — | **Out of scope.** No write code exists. Any label write-back requires separate validation and authorization. | — | N/A | — |

### 4.3 Operational (Step 5)

| ID | Check | Env | Expected | Actual | Evidence | Status | Prov. |
|---|---|---|---|---|---|---|---|
| O1 | Backend rejects missing/invalid tokens (bad signature, audience, tenant, issuer, expired) and ignores the demo header in entra mode | Container | 401 with specific code | as expected | `test_auth.py` | **Pass** | SIMULATED (local RSA issuer) |
| O2 | Valid token without app role → 403; unprovisioned oid → 403; Champion token cannot decide; Steward token for a user without collection scope → 403; Steward with scope → 200 | Container | as stated | as expected | `test_role_required_and_enforced_by_backend` | **Pass** | SIMULATED |
| O3 | Live Entra sign-in with test identities, role assignment, denial without role | Test tenant | token from Entra with `roles`, the same matrix as O1/O2 | Not run; **the web UI has no MSAL sign-in** (API-only enforcement) | — | **Blocked** (D1, D7) + **gap G1** | — |
| O4 | 429 with `Retry-After` honoured, 503 without header → backoff, **no duplicate proposals** | Container | sleeps `[7.0, 2.0]`; 5 unique proposals | as expected | `test_429_honours_retry_after_without_duplicates`, `test_scan_through_service_with_throttling_creates_one_proposal_per_item` | **Pass** | SIMULATED |
| O5 | Retry exhaustion → `error`, not `unlabeled` | Container | status `error`, code 429 | as expected | `test_retry_exhaustion_is_an_error_not_unlabeled` | **Pass** | SIMULATED |
| O6 | Live throttling behaviour | Test tenant | — | Not run (not induced deliberately against Microsoft) | — | **Blocked / not planned** | — |
| O7 | Outbound connections: app + local model during real inference | Container | only 127.0.0.1 | app: 18 connects, all `127.0.0.1:11434`; Ollama: 87 connect calls, 0 non-loopback | `strace_app_connect.txt`, `strace_ollama_connect.txt` | **Pass** | LIVE (local) |
| O8 | Demo/app makes no outbound connections | Container | 0 | 0; static scan clean | `verify_offline.txt` | **Pass** | LOCAL |
| O9 | Outbound monitoring during Graph sync (only `login.microsoftonline.com`, `graph.microsoft.com`, SharePoint download host) | Test tenant host | only those hosts | Not run | — | **Blocked** (D1–D4) | — |
| O10 | Monitoring in the customer environment (firewall/proxy logs, Defender) | Customer | — | — | — | **Pending (customer)** | — |
| O11 | **Real configured local model** on fictional docs, expectations fixed before the run | Container (4 vCPU, CPU only) | 16 docs: final level = expected; review where expected | **16/16 end-to-end pass.** Model called on 14 docs; **its own suggestion matched 10/14**. In all 4 mismatches it suggested a *lower* level (3× `public` for confidential files, 1× board_restricted for a confidential file). The rules cross-check caught every one and sent it to review (`model_rules_disagree`). Model latency 5.8–16.4 s/doc (mean 8.3 s) on CPU. | `model_eval_expected.json` (written 13:34:19Z, staged in git as blob `1646ac64…` before the 13:34:41Z run; `defined_at` field corrected from a mistyped 13:45Z, levels unchanged), `model_eval_result.json` (model `qwen2.5:3b-instruct` Q4_K_M, digest `357c53fb…`, Ollama 0.40.19) | **Pass** for the safeguarded pipeline; **the model alone is not reliable enough to use without the rules cross-check** | LIVE (local model) |

### 4.4 Defects found and fixed this session

| # | Defect | Fix | Retest |
|---|---|---|---|
| F1 | Mock label fixture used a non-Graph shape (`sensitivityLabel`); failures (DKE, 403, unsupported) were not distinguishable from "no label" | Neutral `label_result` statuses; fixture regenerated in documented v1.0 shape (`tools/make_manifest.py`) | test_labels_graph, test_workflow |
| F2 | Unknown label GUIDs had no path to a human | `label_mapping` table, pending queue, admin API + UI, audit events | L9 |
| F3 | Label-only change (eTag changes, cTag doesn't) did not invalidate decisions | Snapshot includes eTag/cTag/label status+GUID; staleness reasons `existing_label_changed`, `item_version_changed`, `access_revoked` | L11 |
| F4 | No live connector existed; scope/throttling untested | `gtcc/graph.py` (read-only), `graph` collection kind, Retry-After handling, request-id capture | O4, O5, B5 |
| F5 | No backend authentication beyond a demo header | `--auth entra` with JWKS RS256 validation + app roles + provisioned oid | O1, O2 |
| F6 | `audit()` crashed when the content hash was unavailable (access denied) | Null-safe | test_workflow |
| F7 | `fileDecryptionDeferred` (documented 423 code) not handled | Added to `EXTRACTION_ERROR_CODES` | — (doc-driven) |
| F8 | Model-eval expectation file carried a wrong `defined_at` | Corrected with a note; content unchanged (verified against git index) | — |

**Open gaps (not fixed):**
- **G1.** ~~No interactive Entra sign-in in the web UI~~ → **closed in session 2** (§7). Originally: no interactive Entra sign-in in the web UI. Entra mode needs a client that acquires tokens (for example MSAL.js with auth code + PKCE), or a reverse proxy that does.
- **G2.** ~~Library root only~~ → **closed in session 2** (§7). Originally: the connector reads the library root only (no folders, no `delta`).
- **G3.** `CertificateCredential` needs `msal`, which is not installed or tested here.

## 5. Blocked checks — dependencies, procedure, pass criteria

**Dependencies**
- **D1** Authorized non-production M365 tenant, with written authorization and fictional files only.
- **D2** App registration `GTCC-Pilot-ReadOnly`, certificate credential (secret acceptable in the test tenant only), *one* application permission. Use **Sites.Selected** (`883ea226-…`) for B1, then **Lists.SelectedOperations.Selected** (`23c5a9bd-…`) for B2, in separate runs or separate app registrations. A Privileged Role Administrator grants admin consent.
- **D3** Test site A with libraries `PilotDocs` (approved) and `SiblingDocs`. Site B with one library. Fictional files in PilotDocs:
  - `labeled.docx`, carrying a non-encrypting label whose GUID you record;
  - `unlabeled.docx`;
  - `encrypted.docx`, carrying an encrypting label;
  - optionally `dke.docx`, a DKE-labelled file.

  Put one fictional file in SiblingDocs.
- **D4** Network allow-list for `login.microsoftonline.com`, `graph.microsoft.com` and `{tenant}.sharepoint.com` from the test host only.
- **D5** Sensitivity labels enabled for SharePoint/OneDrive files in the tenant. Labels published to the uploading test user.
- **D6** A test user who can change a label in SharePoint (for L13).
- **D7** API app registration exposing app roles `GTCC.*`, plus test users assigned (and one not assigned).

**Grant (by SharePoint admin with an admin tool holding Sites.FullControl.All, not by GTCC):**
```http
POST https://graph.microsoft.com/v1.0/sites/{siteA-id}/permissions
{"roles":["read"],"grantedToIdentitiesV2":[{"application":{"id":"<client-id>","displayName":"GTCC-Pilot-ReadOnly"}}]}

POST https://graph.microsoft.com/v1.0/sites/{siteA-id}/lists/{PilotDocs-list-id}/permissions
{"roles":["read"],"grantedToV2":{"application":{"id":"<client-id>","displayName":"GTCC-Pilot-ReadOnly"}}}
```
Record the returned permission ids (needed for revocation).

**Run:**
```bash
export GTCC_CLIENT_SECRET=...      # test tenant only; or --cert-key key.pem --cert-thumbprint <hex>
python tools/tenant_probe.py --config probe.json --grant site --out evidence/<date>/probe_site.json
python tools/tenant_probe.py --config probe.json --grant list --out evidence/<date>/probe_list.json
# then a real scan through the app:
python -m gtcc --db data/pilot.sqlite3 reset
python -m gtcc --db data/pilot.sqlite3 add-graph-collection --name "PilotDocs (test tenant)" --config pilot_collection.json
python -m gtcc --db data/pilot.sqlite3 serve     # Policy Setup → map labels; Classification Results → scan the graph-… collection
```
`probe.json` fields are listed in the `tools/tenant_probe.py` docstring. `pilot_collection.json` is `{"tenant_id","client_id","site_id","drive_id","credential":{"type":"secret_env"}}`.

**Pass criteria**

| Check | Pass when |
|---|---|
| B1 | `summary.file_access = pass`: approved list/content 200; other site + drive 403. Sibling is 200 here, which is expected for a site grant. Request-ids recorded. |
| B2 | `summary.file_access = pass`, **including sibling list/content = 403**. Any 200 on the sibling means list-level enforcement failed: fall back to the B1 design with a single-library site. |
| B3 | `token_claims.roles` is exactly `["Sites.Selected"]` or `["Lists.SelectedOperations.Selected"]`, and `tenant_wide_roles_in_token` is empty. Otherwise the probe aborts. |
| L1 | `summary.label_retrieval = pass` under the same grant: labeled → 200 + expected GUID; unlabeled → 200 + `unlabeled`; sibling → 403 (list grant). **If 403 on the approved item while file access passes:** label retrieval is not available under Selected scopes. Do **not** add Files.Read.All without explicit written authorization. Options: (a) content-only pilot, or (b) an authorized Files.Read.All run in the test tenant with `--allow-tenant-wide`, as a separate, labelled experiment. |
| L4/L5 | Encrypted → 200 with label (content may be unreadable → `unreadable` flag). DKE → 423 `fileDoubleKeyEncrypted`. Neither appears as `unlabeled` in the app. |
| L13 | Change only the label on `labeled.docx` in SharePoint, then run `check-changes` in the app. The approved decision becomes `stale` with `existing_label_changed`. Record eTag/cTag before and after. |
| L14 | Probe `body.labels` keys are ⊆ {`sensitivityLabelId`,`assignmentMethod`,`tenantId`}. Otherwise update `parse_extract_response` and the fixture. |
| O3 | Start `serve --auth entra --tenant-id <tid> --audience api://<api-app-id>`. Get a token for each test user (for example `az account get-access-token --resource api://<api-app-id>`, or MSAL). Assigned Steward → 200 on `/api/queue`. Unassigned user → 403 `no_app_role`. Champion → 403 on decide. Record the decoded claims (no signature) and the HTTP results. |
| O9 | While running B1/B2 and a scan, capture connections on the host (`ss -tnp`/`strace -e connect` on Linux; `Get-NetTCPConnection` / Sysmon EID 3 on Windows). Only the D4 hosts plus 127.0.0.1 appear. |

## 6. Pilot readiness decision (tied to observed results)

| Question | Answer | Basis |
|---|---|---|
| What was implemented and executed? | Read-only Graph connector + `graph` collection kind; neutral label outcomes; customer label mapping with a human resolution path; revision-tied decisions; Entra token validation; boundary probe. All executed against MOCK/SIMULATED services. The local model executed **for real**. | §2, §4 |
| Can it access **only** the approved site/library? | **Not demonstrated.** The code limits itself to one drive and the probe can detect leaks (SIMULATED), but the actual boundary is enforced by Microsoft and has not been observed. | B1–B3 Blocked |
| Can it retrieve labels under the **same** boundary? | **Unknown, and at risk.** Microsoft documents only Files.Read.All-class scopes for `extractSensitivityLabels`. | L1 Blocked; §3 |
| Encryption/version cases verified | Labeled, unlabeled, encrypted-supported, DKE, access-denied, unsupported, foreign-tenant, unmapped, label-only change, content change: all verified in MOCK/SIMULATED only. Real SharePoint eTag/cTag semantics not observed. | L2–L13 |
| Entra | Backend enforcement verified with locally signed tokens. No live Entra sign-in; the UI has no sign-in (G1). | O1–O3 |
| Local model | Real model run: pipeline 16/16 with the rules cross-check; model alone 10/14, with unsafe *downgrades* caught by the cross-check. Only loopback connections observed. | O7, O11 |
| **Internal demo** | **Ready.** Fictional data, simulation mode, no outbound connections. | O8, demo run |
| **Synthetic-data tenant pilot** | **Not yet. Ready to start as soon as D1–D5 exist.** Gate: B1 or B2 pass, B3 pass, and L1 decided (pass, or a written decision to run content-only). Fix G1 or use API-only access for O3. | §5 |
| **Customer-data pilot** | **Not ready.** It needs: the synthetic pilot passed; O9 on the customer host and O10 by the customer; certificate credential tested (G3); written authorization for the exact permission set. | — |

## 7. Session 2 (2026-12-03, base `f29308b`)

**Goal:** determine whether existing Purview labels can be read in SharePoint Online with **only** an approved site- or library-level permission, through the platform itself.

### 7.1 Tenant availability: none (Step 1 Blocked)

Checked at 15:14Z. Evidence: `tenant_availability_session2.txt`.
- No tenant, client, site or drive identifiers.
- No credentials or certificates.
- No probe or collection configs.
- `graph.microsoft.com` is blocked by this environment's network policy.

Therefore `tools/tenant_probe.py` (live) and `tools/pilot_scan.py` (live) were **not run**, and **no test in this session ran against Microsoft 365**. No permission, tenant setting or data was changed anywhere.

### 7.2 What was built and executed

| ID | Work | Env | Expected | Actual | Evidence | Status | Provenance |
|---|---|---|---|---|---|---|---|
| S1 | **Nested-folder scanning.** `GraphConnector` walks sub-folders breadth-first: `GET /drives/{d}/items/{folder}/children` + paging. Depth limit 20. A denied sub-folder is recorded (path, HTTP status, request-id) in the scan result and the `scan_completed` audit event; a denied library root fails the scan. | Container | Paths `/A/B/deep.docx` etc.; paging inside folders; `/Denied` 403 recorded; depth limit recorded | as expected | `tests/test_labels_graph.py::TestNestedFolders` (3) | **Pass** | SIMULATED |
| S2 | Probe check `label_nested_labeled` (label of a file in a sub-folder, same grant) | Container | 200 + expected GUID | as expected for both `--grant site` and `--grant list` | `tenant_probe_selftest_{site,list}.json` | **Pass** | SIMULATED |
| S3 | **Platform pilot run** `tools/pilot_scan.py`: scan via a `graph` collection → per-item label status/GUID/mapped level/flags/request-id vs. expectations. Then a test-steward decision, a label-only change, a recheck (staleness), a rescan and the audit trail. | Container, fictional sample docs | labeled → mapped `confidential`; nested labeled → `confidential`; unlabeled → `unlabeled`; DKE → `extraction_failed` + `label_unavailable`; Board-labeled file whose content matches Confidential → `would_downgrade`, and confirm without a reason refused; label-only change (eTag moves, cTag not) → `existing_label_changed`, rescan shows the new label mapped (admin mapping audited); sibling drive never called; only GET/POST | as expected; 5/5 items pass; denied folder `/HR-restricted` recorded | `pilot_scan_selftest.json`, `tests/test_pilot_scan.py` (5), `pilot_results_simulated_graph.png` | **Pass** | SIMULATED |
| S4 | **Display of outcomes** in the UI. Results and review cards show the folder path and a label-status badge (Label read / No label / Label could not be extracted / Access denied / Other tenant's label only / Label not mapped / Error / File type not labelable), EN + AR. | Chromium headless | Each S3 outcome visible and distinct | as expected; no page errors | `pilot_results_simulated_graph.png` | **Pass** | LOCAL UI + SIMULATED data |
| S5 | **Browser Entra sign-in.** `web/auth.js`: authorization code + PKCE (S256), no library, no secret, authority from `/api/auth-config`, token in `sessionStorage` only, code removed from URL, `state` checked. Server: `serve --auth entra … --spa-client-id … --api-scope …`, CSP `connect-src` limited to the authority, `/api/me`. | Chromium headless + simulated IdP `tests/fake_entra.py` (real RS256, JWKS fetched over HTTP) | Unauthenticated API call 401 (demo header ignored); Steward signs in, name/role shown, confirms in UI (Approved); Champion refused server-side (`role_champion_lacks_review.decide`); no-role user → "no GreenTrust app role"; unprovisioned oid → "not provisioned"; forged redirect (`state` mismatch) rejected with no token request; sign-out clears the session | as expected | `tests/test_entra_browser.py` (6), `entra_signin_steward_simulated_idp.png` | **Pass** | SIMULATED IdP (not Entra) |
| S6 | `provision-user` CLI / `link_entra_identity`: admin only, GUID only, audited `identity_linked` | Container | as stated | as expected | `tests/test_auth.py::TestProvisioning` | **Pass** | LOCAL |
| S7 | **Defect found and fixed: concurrent API requests corrupted the shared SQLite connection.** The browser's parallel calls in entra mode caused `sqlite3.InterfaceError` → HTTP 500/403. Demo mode had the same latent race. Fix: API calls are serialized on an app lock. | Container | 150 parallel GETs all 200 | **fails before the fix, passes after** | `tests/test_concurrency.py` | **Pass** | LOCAL |
| S8 | Demo mode unchanged (identity picker, walkthrough) | Chromium | as before | as expected, no page errors | manual Playwright check (session log) | **Pass** | LOCAL |
| S9 | Full suite | Container | all pass | **80 tests, OK** (64 baseline + 16 new) | `unittest_run_session2.txt`; `verify_offline.txt` (0 outbound) | **Pass** | mixed, per module |

### 7.3 Live checks (unchanged: all Blocked)

| Check | Status | Dependency |
|---|---|---|
| Site-scoped access boundary (`--grant site`) | **Blocked** | tenant + `GTCC-Pilot-Site` app + site grant |
| Library-scoped access boundary (`--grant list`) | **Blocked** | tenant + `GTCC-Pilot-List` app + list grant |
| **Site-scoped label reading** | **Blocked: neither passed nor failed** | same |
| **Library-scoped label reading** | **Blocked: neither passed nor failed** | same |
| Live platform scan (nested, label-only change, unlabeled, DKE) | **Blocked** | a probe pass first |
| Live Entra sign-in / roles | **Blocked** | API + SPA app registrations, test users |

Exact setup, values, commands and pass criteria: **`docs/TENANT_ADMIN_HANDOFF.md`**. Purview integration counts as **verified** only when a live platform scan returns the expected label **and** the same app permissions are shown to deny access outside the approved boundary. Neither has happened.

### 7.4 Readiness decision (session 2)

| Stage | Decision | Basis |
|---|---|---|
| **Internal demo** | **Ready** | Simulation mode, fictional data, 0 outbound connections, 80/80 tests |
| **Fictional-data tenant pilot** | **Ready to start; not passed.** The code, probe, pilot runner, sign-in and handoff are complete and rehearsed against simulated services. Pass requires the handoff §5 criteria, including label reading under a Selected-only grant, which Microsoft does not document. | §7.2, §7.3 |
| **Customer-data pilot** | **Not ready** | Needs a passed fictional-data pilot plus customer-host network monitoring, and written authorization for the exact permission set |

## 8. Session 3 (2026-12-03, base `2042147`)

**Scope:** a review PR, a customer demo on fictional data, and a stricter administrator handoff. **No tenant work.** The live pilot stays **pending** until an authorized administrator runs it in a non-production tenant.

| ID | Work | Expected | Actual | Evidence | Status | Provenance |
|---|---|---|---|---|---|---|
| D1 | `tools/demo_rehearsal.py`: the real UI scanning the **simulated** SharePoint library used by the pilot self-test (nested file, DKE-protected file, Board-labelled file whose content reads Confidential, denied `/HR-restricted` folder). It can make a label-only change from the terminal. | Every beat of `docs/DEMO_SCRIPT.md` reproducible | Scripted Chromium run: nested path shown; DKE "Label could not be extracted" and Confirm disabled; confirm-without-reason on the downgrade refused (`reason_required_for_flagged_item`); escalate → owner keeps Board Restricted; label-only change → `decision_marked_stale` (`existing_label_changed`); hash chain intact; no page errors | `docs/demo/*.png`, `tests/test_demo_and_redaction.py::TestDemoRehearsal` | **Pass** | LOCAL UI + SIMULATED SharePoint/Purview |
| D2 | Scope preview shows the label status (Label read / No label / Label could not be extracted), so a protected file no longer looks unlabeled before the scan | Distinct badges | as expected | `docs/demo/2_results.png` | **Pass** | LOCAL UI + SIMULATED data |
| D3 | `tools/redact_evidence.py`: consistent placeholders across files; Microsoft permission constants kept; the map stays in git-ignored `pilot/`; refuses JWTs, PEM blocks and secret fields | as stated | as expected; also run on the session-2 self-test evidence (38 values replaced, no residue) | `tests/test_demo_and_redaction.py::TestRedaction` (2) | **Pass** | LOCAL |
| D4 | Handoff: administrator runs both Selected-only configurations from their own workstation; certificates stay there; redacted evidence only; §5a "file access passes, label extraction fails → record both and pause"; **`Files.Read.All` has no approval** | — | written | `docs/TENANT_ADMIN_HANDOFF.md` | Done | — |
| D5 | Full suite | all pass | **83 tests, OK** (80 + 3), 0 skipped | `unittest_run_session3.txt` | **Pass** | mixed, per module |

Live checks (§7.3) are unchanged: **all Blocked**. Site- and library-scoped label reading have neither passed nor failed. Readiness (§7.4) is unchanged: internal demo **ready** (now also scripted for customers, with the simulation disclosed on screen and in the script); fictional-data tenant pilot **ready to start, not passed**; customer-data pilot **not ready**.

### 8.1 Isolated Entra test tenant (added later in session 3)

The user has no company test tenant. `docs/ENTRA_TEST_TENANT_SETUP.md` covers an isolated CyberAbeer Entra tenant with a P2 trial (Microsoft Learn documents only a P2 trial, and P2 includes P1). It sets up the SPA redirect URI `http://localhost:8765/`, two app registrations with no client secret, two synthetic users, and an app-specific Conditional Access policy targeting `GTCC-Pilot-API`. The policy goes report-only, then on for one user, then on for all users, with live MFA evidence (E1–E4) required before password-only sign-in is turned off (E5–E6). **Not run.** Every tenant change is a pause point for the user.

Supporting changes:
- `gtcc reset --with-sample-scan` prepares a review queue for the sign-in test;
- `tools/redact_evidence.py` now also removes IPv4 addresses and sign-in-log location data, while keeping the MFA fields.

Two new tests; **85 tests pass**. This tenant has no SharePoint, so the **Purview label pilot remains pending**, and readiness (§7.4) is unchanged.

## 9. Session 4 (2026-12-03, base `7fc918a`): live test blocked pending a test tenant

| Step | Result | Evidence |
|---|---|---|
| Microsoft 365 Developer Program E5 sandbox | **Not available.** The user's dashboard says the account does not currently qualify. Microsoft Learn lists only Visual Studio Professional/Enterprise subscribers, ISV Success / Microsoft AI Cloud Partner Program members, and Premier/Unified Support customers. No paid alternative was approved. | `evidence/2026-12-03/tenant_availability_session4.txt` (user-reported; no account details kept) |
| Company or customer non-production tenant | None available | same |
| Live permission probes, live app scan | **Not run** | — |

| Check | Status |
|---|---|
| Site-scoped file access (`Sites.Selected`) | **BLOCKED**, no tenant |
| Site-scoped label retrieval | **BLOCKED** |
| Library-scoped file access (`Lists.SelectedOperations.Selected`) | **BLOCKED** |
| Library-scoped label retrieval | **BLOCKED** |
| Normal app scan against SharePoint | **BLOCKED** |

**Purview integration: not verified.** It passes only when a live app scan returns the expected label inside the approved SharePoint scope **and** the same connector permissions are shown to deny access outside it (handoff §5). `Files.Read.All` stays out of scope.

**Next step:** ask a customer's IT admin to run `docs/TENANT_ADMIN_HANDOFF.md` in a non-production tenant with fictional files. The request text is in `docs/CUSTOMER_TEST_TENANT_REQUEST.md`.

Readiness (§7.4) is unchanged.

