# GreenTrust Classification Companion — local simulation

**رفيق التصنيف من GreenTrust** — a privacy-first, bilingual (Arabic/English) data classification companion for organizations that use Microsoft 365. It turns an organization's written classification policy into rules an administrator reviews, then recommends labels for authorized files. **No label is ever applied without a human decision. That includes Confidential and every custom class.**

Classification is the first module of the GreenTrust data-governance product. Its policy, asset, ownership, decision and audit records are designed so that later modules can reuse them: data inventory, ownership assignments, quality checks and policy exceptions (see `docs/ARCHITECTURE_DECISIONS.md`).

| | |
|---|---|
| Runs on | A personal Windows PC with Python 3.10 or newer, and no other dependencies. A VM is optional. |
| Needs | No Microsoft tenant, no Enterprise licence, no employer data, no paid AI API, no internet after installation |
| Data | Only fictional data: a fictional policy in English and Arabic, 20 fictional document files (18 items in the mock library; one item reuses another file's content) and 6 fictional people |
| Inference | **Rules baseline by default** (deterministic, no AI model). An optional local model (Ollama on `127.0.0.1`) sits behind a replaceable interface. |
| Microsoft | The demo uses a **mock** Graph connector, whose manifest follows the documented v1.0 `driveItem` / `extractSensitivityLabels` shapes. A read-only live `GraphConnector` (`gtcc/graph.py`) and a tenant boundary probe (`tools/tenant_probe.py`) exist. **Neither has been run against a tenant yet**; see [`docs/VALIDATION_REPORT_2026-12-03.md`](docs/VALIDATION_REPORT_2026-12-03.md). No write-back. |
| Phase 2 docs | [`docs/MICROSOFT_IMPLEMENTATION_GUIDE.md`](docs/MICROSOFT_IMPLEMENTATION_GUIDE.md), [`docs/MICROSOFT_UPDATE_REGISTER.md`](docs/MICROSOFT_UPDATE_REGISTER.md), [`docs/VALIDATION_REPORT_2026-12-03.md`](docs/VALIDATION_REPORT_2026-12-03.md) (pilot readiness, evidence in `evidence/2026-12-03/`) |

---

## 1. Install on Windows (native, recommended)

You need **Git for Windows** and **Python 3.10 or newer** (3.12 or 3.13 recommended; from python.org, tick **"Add python.exe to PATH"**). No `pip install` is needed: the app uses only the standard library.

**First-time setup** (PowerShell). Fetch only the `classification-companion` folder. A full checkout of this repository fails on Windows, because another folder (`design-system/`) contains a file name longer than Windows allows.

```powershell
cd $HOME\Documents
git clone --filter=blob:none --no-checkout --branch claude/data-classification-companion-7va9tz https://github.com/abeersss/greenTrust.git greenTrust-companion
cd greenTrust-companion
git sparse-checkout set classification-companion
git checkout claude/data-classification-companion-7va9tz
cd classification-companion
python --version
python tools\demo_rehearsal.py --reset
```

Then open <http://127.0.0.1:8765>. `--reset` creates fresh fictional demo data. Leave the PowerShell window open while you use the app.

**Every later launch** keeps your reviews and audit log:

```powershell
cd $HOME\Documents\greenTrust-companion\classification-companion; python tools\demo_rehearsal.py
```

Stop it by closing the window, or by typing `q` and Enter. Start over with fresh fictional data only when you mean to: `python tools\demo_rehearsal.py --reset`. To get later updates, run `git pull` in `greenTrust-companion`.

The plain app without the simulated SharePoint library (`python -m gtcc serve`, below) also keeps its data between launches. Its data file is separate (`data\gtcc.sqlite3`).

All commands below run from that folder. Each one also has a double-click script in `scripts\`.

| Task | Command | Script |
|---|---|---|
| Start the app | `python -m gtcc serve` then open <http://127.0.0.1:8765> | `scripts\start.bat` |
| Run the tests | `python -m unittest discover -s tests -t . -v` | `scripts\test.bat` |
| Reset demo data | `python -m gtcc reset` (or the **Reset demo data** button on the Demo Walkthrough screen) | `scripts\reset.bat` |
| Run the scripted end-to-end demo | `python -m gtcc demo` | `scripts\demo.bat` |
| Verify offline operation | `python -m gtcc verify-offline` | `scripts\verify-offline.bat` |
| Verify the audit hash chain | `python -m gtcc check-audit` | |
| Use another port | `python -m gtcc serve --port 9000` | |
| **Customer demo** (fictional data, **simulated** SharePoint/Purview); keeps data between launches | `python tools\demo_rehearsal.py` (add `--reset` to start over), then follow [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) | |

Local data lives in `data\gtcc.sqlite3`. Override the location with `set GTCC_DB=C:\path\file.sqlite3`. Reset deletes only that file. The sample files in `sample_data\` are opened read-only and never modified, and a test checks this with SHA-256 hashes.

If the Arabic text in the console looks garbled, run `chcp 65001` first. The browser UI is not affected.

## 2. Try the demo (5 minutes)

Open <http://127.0.0.1:8765>. It starts on **Demo Walkthrough**. Each step has two buttons: **Open screen** shows you where to do it yourself, and **Do it for me** does it through the same API the screens use. The **Acting as** menu switches between the fictional people:

| Person (fictional) | Role | Can do |
|---|---|---|
| Layla | Administrator | Edit and approve the policy, add collections, manage access, run demo controls |
| Omar | Data Champion | Preview scope and run scans. He prepares the work but cannot decide or apply. |
| Sara | Data Steward, Mock SharePoint | Confirm, change or escalate proposals in her collection, and apply approved labels in simulation |
| Khalid | Data Steward, local folder | The same, but only for the local-folder collection |
| Noura | Data Owner | Resolve escalations and apply in simulation |
| Ahmed | Auditor | Read-only access to the audit log |

The five screens:

1. **Policy Setup.** Paste a policy in English and/or Arabic, or load the fictional sample. Configure levels (Public, Internal, Confidential and the custom *Board Restricted*). Click **Extract candidate rules**. Each rule shows its exact source clause in both languages. Edit level, indicator phrases, regex patterns or the enabled flag, and resolve flags:
   - **unclear** — clause 3.9 is vague and names no level;
   - **conflict** — the clauses 3.6 "project budget" → Internal and 3.7 "budget" → Confidential overlap;
   - **translation mismatch** — the English and Arabic texts of a clause name different levels.

   Approval is blocked until every flag is resolved. Approving creates an immutable, hashed policy version.
2. **Classification Results.** Pick a collection, click **Show files in scope** to list the files before anything is read, then **Start scan**. For each file you see its current label, the proposed label, a short reason, the exact approved clause (EN and AR), flags, and the method used (`rules`). A scan only creates proposals.
3. **Review Queue.** Filter by level, review status, flag or existing-label conflict. You can **Confirm**, **Change** (reason required) or **Escalate** to the Data Owner (reason required). Flagged items need a reason even to confirm. Unreadable files need an explicit level choice. **Apply label (simulated)** works only on approved, current decisions.
4. **Audit Log.** An append-only, hash-chained log, filterable, with JSON and CSV export.
5. **Demo Walkthrough.** The guided steps, plus a panel listing *what is rules, what is a model, what is seeded data*.

The mode badge in the header always shows which inference mode is running and which policy version is approved.

### What the seeded documents demonstrate

| File (mock SharePoint) | Lang | Existing label | Proposed | Demonstrates |
|---|---|---|---|---|
| payroll_march_2026.docx | EN | — | Confidential (§3.1) | Approving a Confidential recommendation, then simulated application |
| board_minutes_q3_2026.md | EN | Confidential | Board Restricted (§3.3) | Custom class, and a conflict with the existing label |
| staff_newsletter_nov_2026.md | EN | — | Internal (§3.5) | The reviewer *changes* it to Public, with a reason |
| press_release_product_launch.txt | EN | Public | Public (§3.4) | Existing label agrees with the proposal |
| project_budget_2027.md | EN | — | Confidential + **conflict** (§3.6 vs §3.7) | Conflicting rules routed to review |
| vendor_contract_draft.txt | EN | Public | Confidential (§3.7) | Existing-label conflict; stays pending, so apply is refused |
| meeting_notes_misc.txt | EN | — | Internal (default §3.10) + **ambiguous** | Escalation to the Data Owner. It is never silently treated as low sensitivity. |
| scanned_agreement.pdf | — | — | none + **unreadable** | An unreadable file goes to review and the reviewer must choose a level |
| customer_list.txt (2 versions) | EN | — | Confidential (§3.8) | **Changed after approval**, so the decision becomes stale and apply is refused |
| محضر_اجتماع_مجلس_الإدارة.txt | AR | — | Board Restricted (§3.3) | Arabic document, custom class |
| بيانات_الموظفين.docx | AR | — | Confidential (§3.2) | Arabic .docx with national ID and date of birth |
| تعميم_سياسة_الإجازات.txt | AR | Public | Internal (§3.5) | Arabic existing-label conflict |
| بيان_صحفي_افتتاح_الفرع.md | AR | — | Public (§3.4) | Arabic Public document |
| q4_forecast_protected.docx | EN | Confidential (label readable) | none + **unreadable** | Encrypted content: the label is known but the content can't be analysed |
| merger_model_dke.xlsx | EN | — (`extraction_failed`) | none + **unreadable**, **label unknown** | DKE (423 `fileDoubleKeyEncrypted`) is never treated as unlabeled |
| legacy_finance_note.docx | EN | GUID not in mapping (`unmapped`) | Confidential (§3.1) + **label not mapped** | The admin maps or rejects the label in Policy Setup → Sensitivity label mapping |
| hr_case_restricted.docx | EN | — (`access_denied`) | none + **access denied** | Graph 403 is not "unlabeled" |
| partner_brief_external.docx | EN | another tenant's label only | Confidential (§3.1) + **label unknown** | Foreign-tenant label is not "unlabeled" |

The press release also changes its label in a second manifest version without any content edit: the eTag changes and the cTag does not. A decision made before that change becomes stale.

The local-folder collection (`sample_data/local_folder_demo`) adds an English onboarding checklist that already has a matching label, an Arabic customer list that is Confidential, and a `.png` image that is unreadable because there is no OCR.

## 3. Where rules, a model and seeded data are used

| Step | How it works in this build |
|---|---|
| Policy → candidate rules | A **rules-based extractor** (`gtcc/policy.py`): numbered clauses, quoted indicator phrases, level-name detection, vague-word and overlap checks. No AI model. The administrator then edits and approves the rules. |
| File → proposal | **`RulesEngine`** (default): approved indicator phrases plus optional regex, matched with Arabic-aware normalization. If several levels match, the most sensitive wins, unless the administrator routed that conflict to review. |
| Optional model | `LocalModelEngine`: Ollama on `127.0.0.1`. Its answer counts only if it cites an approved rule for the same level **and** agrees with the rules engine. Otherwise the item is flagged for review. Non-loopback URLs are refused. |
| Documents, people, existing labels, the "external edit" | **Seeded fictional demo data.** Existing labels come from the mock manifest or the `.gtcc-labels.json` sidecar. "Simulate external edit" advances the mock service's version pointer and changes no file. |
| Label application | **Simulated.** Only the app's own `simulated_label_state` table changes. Connectors raise `ReadOnlyViolation` on any write. |

### Optional local model (not needed for the demo)

Hardware: 8 GB RAM is the practical minimum for a 3B-parameter model, and 16 GB is comfortable. A GPU is not required. On CPU, expect roughly 5–30 s per document. Install Ollama for Windows, then run `ollama pull qwen2.5:3b-instruct` while online once, then:

```bat
python -m gtcc reset
python -m gtcc serve --engine local-model --model qwen2.5:3b-instruct
```

If the model is not reachable, the engine falls back to rules and records `rules (local model unavailable — fell back)` as the method. The rules baseline remains the reference, and the model can only add review flags. It was tested here against a stub local server, not a real model (see Test results).

## 4. Verify offline operation

1. `python -m gtcc verify-offline` performs two checks:
   - a static scan of `gtcc/` and `web/` for any non-loopback URL;
   - a full demo run with Python's socket layer instrumented, which must record **0** outbound connection attempts.
2. OS-level check while the app runs: `powershell -ExecutionPolicy Bypass -File scripts\check-connections.ps1` lists the app's TCP connections. Only `127.0.0.1` should appear.
3. Strongest check: disconnect Wi-Fi/Ethernet, or run `scripts\block-outbound.ps1` as Administrator to block Python outbound in Windows Firewall. Restart the app and run the walkthrough. Everything works because the UI loads no CDN fonts or scripts (CSP `default-src 'self'`) and the server binds to `127.0.0.1` only. Remove the rule with `-Remove`. If `python` resolves to the Microsoft Store stub, edit the script's program path to your real `python.exe`.

## 5. Optional: run it in a VMware guest

The VM gives isolation only; nothing in the app needs it.

1. Create a guest in VMware Workstation Player/Pro: Windows 10/11 or Ubuntu 22.04+, 2 vCPU, 4 GB RAM (8–16 GB if you also want the local model), 30 GB disk.
2. Install Python 3.12+ inside the guest. On Windows, follow section 1. On Ubuntu Python 3 is usually preinstalled: `sudo apt install python3`.
3. Copy the `classification-companion` folder in through a shared folder, drag-and-drop or `git clone`.
4. Isolate the guest: VM Settings → Network Adapter → **Host-only**, or untick **Connected** to disconnect. Take a snapshot named "clean".
5. Inside the guest: `python3 -m gtcc serve`, then open <http://127.0.0.1:8765> in the guest's browser. To browse from the host instead, use `python3 -m gtcc serve` behind an SSH tunnel (`ssh -L 8765:127.0.0.1:8765 user@guest`). The app intentionally does not listen on external interfaces.
6. Run the tests with `python3 -m unittest discover -s tests -t . -v`. Revert to the snapshot to start over.

## 6. Test results (this build)

**2026-12-03, session 4, Windows 11, Python 3.13.14 (standard library only):** `python -m unittest discover -s tests -t . -v` ran **86 tests: 77 passed, 0 failed, 9 skipped**. The 9 skipped are the Entra-mode sign-in tests (`test_auth.TestEntraMode`, 3; `test_entra_browser`, 6). They need the test-only `cryptography` package, and Node + Playwright for the browser test. Install them only if you work on Entra sign-in (`pip install cryptography`). Log: `evidence/2026-12-03/unittest_run_session4_windows.txt`. The browser demo path (policy rules, scan, approve, reject, audit, in English and Arabic) was also clicked through on Windows; see `docs/DEMO_SCRIPT.md`.

The earlier Linux run, with `cryptography` and Playwright installed:

**2026-12-03, session 3:** `python -m unittest discover -s tests -t . -v` on Python 3.13 (Linux container). Result: **85 tests, all passing, none skipped**. The log is in `evidence/2026-12-03/unittest_run_session3.txt`. **None of these tests talked to Microsoft 365. No tenant is configured.** Provenance per module:

| Module | Tests | Provenance | Covers |
|---|---|---|---|
| `test_policy.py` | 14 | local | Policy extraction (EN/AR/merged), flags, custom levels, approval and versioning |
| `test_workflow.py` | 25 | mock connector | Scan of all 18 mock files and the local folder; review/escalate/apply; staleness; isolation; audit |
| `test_server_engine.py` | 6 | local; model tests use a **stub** model server | HTTP API, CSP, loopback-only model guard, offline checks |
| `test_labels_graph.py` | 16 | mock + **simulated Graph** | Distinct label outcomes; mapping; label-only change; paging, 403/423, 429; `graph` collection; **nested folders** (paging, depth limit, denied sub-folder) |
| `test_pilot_scan.py` | 5 | **simulated Graph**, through the platform | Nested file, mapping, unlabeled vs. unextractable, downgrade needs a reason, label-only change invalidates the decision, audit trail, sibling library never called |
| `test_auth.py` | 5 | **simulated** issuer | Bearer-token validation, app roles, backend enforcement, `provision-user`, `reset --with-sample-scan` |
| `test_entra_browser.py` | 6 | real browser (Chromium) + **simulated identity provider** | Sign-in with PKCE, roles enforced by the server, no-role / unprovisioned users refused, forged redirect rejected. Skipped if Node + Playwright are missing. |
| `test_tenant_probe.py` | 3 | **simulated** | The probe detects a sibling-library leak and refuses tenant-wide tokens |
| `test_concurrency.py` | 1 | local | Parallel API calls (regression for a shared-SQLite race fixed in session 2) |
| `test_demo_and_redaction.py` | 5 (session 4) | **simulated Graph** + local | Customer-demo launcher reproduces every scripted beat; evidence redaction is consistent and refuses tokens/keys |

A real local model (`qwen2.5:3b-instruct` via Ollama) was also run on the fictional documents in session 1 (`evidence/2026-12-03/model_eval_*.json`). Live tenant steps: [`docs/TENANT_ADMIN_HANDOFF.md`](docs/TENANT_ADMIN_HANDOFF.md).

## 7. Simulation vs production identity and authorization

| Aspect | Simulation (this build) | Production (pilot onwards) |
|---|---|---|
| Sign-in | Choose a fictional person in a drop-down; the browser sends `X-Demo-User` | Microsoft Entra ID sign-in. **Built:** `serve --auth entra --tenant-id … --audience … --spa-client-id … --api-scope …` gives browser sign-in (authorization code + PKCE, `web/auth.js`) and server-side token validation (RS256 against tenant JWKS, issuer, tenant, audience, expiry, one `GTCC.*` app role, a user linked with `provision-user`). Tested against a simulated identity provider only. |
| Roles | `person.role` and `person.scopes` columns, seeded | Entra app roles or security groups mapped to Administrator, Champion, Steward, Owner and Auditor; scopes from group membership per collection |
| Enforcement | Server-side checks on every call, re-checked at apply time (revoked reviewer, then blocked) | The same checks, with identities from token claims; access reviews; the app's own Graph access is limited to the approved library (guide §E) |
| Source access | Local files, read-only | App-only Graph with `Sites.Selected` or selected scopes, read-only, certificate credential |
| Audit identity | Fictional ids | Entra object ids and UPNs, retained under the customer's retention policy |

The simulation must never be exposed beyond `127.0.0.1`. The demo identity header provides no security.

## 8. Project layout

```
classification-companion/
  gtcc/            core (standard library only)
    policy.py      policy text → candidate rules + flags
    inference.py   InferenceEngine: RulesEngine, LocalModelEngine
    connectors.py  Connector: LocalFolderConnector, MockGraphConnector (read-only); neutral label results
    graph.py       read-only Microsoft Graph connector (one library, recursive) — not yet run against a tenant
    auth.py        Entra bearer-token validation (--auth entra)
    service.py     versions, scans, review, staleness, simulated apply, audit
    store.py       SQLite schema (append-only audit triggers)
    server.py      127.0.0.1 HTTP server + JSON API
    seed.py        fictional seed data and scripted demo
    offline.py     offline verification
  web/             UI (HTML/CSS/JS, EN + AR/RTL, no external assets)
  sample_data/     fictional policy (EN, AR), documents, mock SharePoint manifest, local folder
  tests/           unittest suite
  scripts/         Windows .bat / .ps1 helpers
  tools/           sample/manifest generators, model_eval.py (real local model), tenant_probe.py (boundary probe), pilot_scan.py (platform pilot run)
  evidence/        dated evidence files (test logs, model run, network traces, doc verification)
  docs/            Microsoft guide, update register, architecture decisions
```
