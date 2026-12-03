# Microsoft 365 Implementation Guide: Read-Only Pilot and Later Write-Back

**Document date:** 2026-12-01 · **Re-verified:** 2026-12-03 (full pages read; see section 0 and `docs/VALIDATION_REPORT_2026-12-03.md`)
**Scope of this document:** how to move the Classification Companion from its local simulation to an authorized, read-only pilot on one SharePoint document library in a customer's Microsoft 365 test tenant, and what a later label write-back pilot would need.
**Status of the build (2026-12-03):** the demo runs as a local simulation with a mock connector. A read-only `GraphConnector` (`gtcc/graph.py`) and a `graph` collection kind now exist, but they have been tested only against a simulated Graph server, **never against a tenant**. Label write-back is not part of the build. Any label write-back requires separate validation and authorization.

> **ملخص بالعربية:** يشرح هذا الدليل كيفية الانتقال من المحاكاة المحلية إلى تجربة محدودة للقراءة فقط على مكتبة مستندات واحدة في SharePoint ضمن بيئة اختبار لدى العميل في Microsoft 365. يوضح الدليل الصلاحيات الأقل امتيازًا (مثل Sites.Selected والصلاحيات المحددة الأحدث)، وخطوات تسجيل التطبيق في Entra ID باستخدام شهادة، والاختبارات السلبية للتحقق من حدود الوصول، وأين تعمل الخدمة والتخزين والاستدلال داخل البيئة المعتمدة لدى العميل دون إرسال أي محتوى إلى خدمات ذكاء اصطناعي خارجية. كما يميّز بين ما توفره Microsoft Purview أصلًا (أنواع المعلومات الحساسة، المصنفات القابلة للتدريب، الوسم التلقائي) وبين القيمة المضافة لهذا المنتج (تحويل سياسة المنظمة المكتوبة بالعربية والإنجليزية إلى قواعد قابلة للمراجعة، والتأكيد البشري لكل تصنيف، وسجل القرارات). كتابة الوسوم (write-back) خارج نطاق الإصدار الحالي، ويشرح الدليل بوابة الموافقة وإجراءات التراجع وسحب الصلاحيات لتجربة لاحقة. جميع المعلومات مؤرخة بتاريخ 2026-12-01، وما لم نتمكن من التحقق منه مُعلَّم بوضوح بأنه غير مُتحقق منه.

---

## 0. How this document was verified (read this first)

| Item | Detail |
|---|---|
| Research date | 2026-12-01 |
| Direct page fetch of `learn.microsoft.com` | **Not reachable** from the research environment (DNS/proxy block). |
| Direct page fetch of `developer.microsoft.com` (Graph changelog) | **Not reachable** from the research environment. |
| Method actually used | Web search engine results whose excerpts came from the official pages (learn.microsoft.com, techcommunity.microsoft.com, devblogs.microsoft.com, Microsoft 365 Message Center mirrors). |
| What that means | A claim marked **"Verified (search excerpt) 2026-12-01"** was seen in an excerpt of the official page on that date, but the full page was not read. Treat these as strong but not final. Re-read the linked page before relying on it for a customer decision. |
| Claims seen only in third-party or community sources | Marked **UNVERIFIED (official source not reachable on 2026-12-01)** or **Community report only**. |
| Background knowledge | Marked **"Background, not re-verified"** with the official URL to check. |

**Re-verification 2026-12-03.** Every official Learn link in this guide and the register was fetched in full from a network that reaches `learn.microsoft.com`. Per-URL HTTP status, final URL and `ms.date` are in `evidence/2026-12-03/doc_verification.json`. Corrections from that pass are marked **[2026-12-03]** below. They are:
- `fileDecryptionDeferred` is a documented 423 code.
- The list-permission POST is on **v1.0**.
- The grant roles are read/write/**owner**/fullcontrol.
- The sensitivity-label *list* endpoint is **beta only**.
- The official supported-file-type list for label extraction now exists.
- `assignSensitivityLabel` returns a `Location` monitor header.

`devblogs.microsoft.com` was not reachable on 2026-12-03, and the techcommunity Purview → OneLake post renders client-side, so its dates stay unverified.

Status vocabulary used throughout: **GA**, **Preview**, **Announced change**, **Unknown**.

This document makes no compliance claims. Confidentiality, data residency and "no external processing" are properties the customer must verify in their own environment using the tests in sections E, F and H.

---

## A. Scope

1. **Current state (simulation).** The app runs locally. Microsoft behaviour is simulated by `MockGraphConnector`, which reads a local manifest that mimics Microsoft Graph `driveItem` JSON and the `extractSensitivityLabels` response shape. No Microsoft tenant is contacted.
2. **Next step (this guide): read-only pilot.**
   - One customer Microsoft 365 **test** tenant (not production).
   - One SharePoint site, one document library, fictional content only.
   - The app reads file metadata, file content (bytes) and existing sensitivity labels.
   - The app **never** writes labels, metadata or files. Every classification proposal requires a human confirmation that is stored locally only.
3. **Out of scope for the current build:** live `GraphConnector`, any write-back (`assignSensitivityLabel`), production tenants, more than one library, Fabric/catalog integration.
4. **Later (section G):** a separately approved write-back pilot.

---

## B. Native Microsoft capabilities vs. this product

### B.1 Two different things called "classification"

| Concept | Applies to | Where it lives | Effect | Relevant here? |
|---|---|---|---|---|
| **Sensitivity label** (Microsoft Purview Information Protection) | Files (Office, PDF), emails, sites/groups/Teams containers, Fabric/Power BI items | Stored with the file/item (file metadata; optionally encryption) | Can enforce encryption, markings, DLP conditions, access policies | **Yes** – this is what we read (and later may write) on SharePoint files |
| **Catalog classification** (Microsoft Purview Data Map / Unified Catalog) | Data assets and columns (databases, lakes, Fabric tables) | Catalog metadata, not inside the file | Descriptive/discovery; no protection by itself | **No** for the pilot. Note: Purview Data Governance retirement was announced (see Update Register) |
| **Sensitive information type (SIT)** | Content detection | Purview classification engine | A detector used by DLP/auto-labeling; not a label | Indirectly (native comparison) |
| **Trainable classifier** | Content detection (ML) | Purview | Detector used by auto-labeling/DLP | Indirectly |
| **Fabric item sensitivity label** | Fabric/Power BI items (lakehouse, report, etc.) | Fabric | Label on the item; inheritance downstream; protection policies | Not in pilot |
| **Fabric endorsement (promoted/certified), domains** | Fabric items/workspaces | Fabric | Trust/discovery signal, not a sensitivity label | Not in pilot |

Rule for our product: **our "class" is an organizational policy level** (e.g., Public / Internal / Confidential / Secret). It is mapped to **sensitivity label GUIDs** via a label-mapping table. It is never written into a catalog "classification".

### B.2 Where native Purview is the better tool (be honest)

| Need | Native Microsoft capability | Status (2026-12-01) | Verdict |
|---|---|---|---|
| Detect well-defined identifiers (national IDs, card numbers, IBANs) at scale | Sensitive information types (e.g., **Saudi Arabia National ID**: 10 digits, keyword within 300 characters, includes an Arabic keyword) | GA – Verified (search excerpt) 2026-12-01 – <https://learn.microsoft.com/purview/sit-defn-saudi-arabia-national-id> | **Native is better.** Do not re-implement SIT detection. |
| Label files at rest across all SharePoint/OneDrive at scale | Service-side auto-labeling policies (with simulation mode) | GA – Verified (search excerpt) – <https://learn.microsoft.com/purview/apply-sensitivity-label-automatically> | **Native is better** for scale and enforcement. Requires E5-level licensing (see C.5). |
| Label as users author documents | Client-side auto-labeling / recommended labels in Office apps | GA – Background, not re-verified – same URL | **Native is better.** |
| Default label for everything in a library | Default sensitivity label for a SharePoint document library | GA – Verified (search excerpt) – <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-default-label> | **Native is better** for blanket defaults. |
| See where labelled/sensitive content is | Content explorer, Activity explorer, Data classification overview | GA – Background, not re-verified – <https://learn.microsoft.com/purview/data-classification-overview> | **Native is better** for tenant-wide visibility. |
| Domain-specific patterns that are not SITs | Custom SITs, trainable classifiers | GA – Background, not re-verified – <https://learn.microsoft.com/purview/classifier-learn-about> | Native is viable but needs admin effort and E5. |

### B.3 Where this product adds value

| Gap in native tooling | What this product adds |
|---|---|
| The organization's classification policy is a written document (often bilingual Arabic/English), not a Purview configuration | Turns the written policy into **reviewable rules with clause traceability** (each rule cites the policy clause/version it came from). |
| Auto-labeling applies labels without a per-item human decision | **Human confirmation for every class**; scans never apply labels. |
| No native "Data Champion / Data Steward" review queue tied to the org's policy | Review queues per role, with reasons and evidence. |
| Native audit records what label changed, not which policy clause justified it | **Decision audit** with policy version, rule id, reviewer, evidence hash. |
| Decisions do not go stale when policy changes | **Stale-decision detection**: a decision becomes stale if content hash/eTag, the existing label, or the policy version changes. |
| Arabic-language policy interpretation and explanation for reviewers | Bilingual rule explanations; optional local model (loopback only). |

Recommended positioning: use the product as a **policy-to-rules and human-review layer** that can **inform** native configuration (e.g., which SITs, which auto-labeling conditions, which library defaults), and later optionally write the confirmed label. Do not position it as a replacement for Purview auto-labeling or DLP.

---

## C. Dated capability table (as of 2026-12-01)

Legend: **VS** = Verified (search excerpt of official page) 2026-12-01. **NV** = not verified (background or third-party only).

### C.1 Reading authorized content

| Operation | API | Status | Permissions | Verification | Official link | Pilot test if unverified |
|---|---|---|---|---|---|---|
| List items in a library | `GET /sites/{site-id}/drives` then `GET /drives/{drive-id}/root/children` (paged) | GA (v1.0) | App: `Sites.Selected` (+ site grant) or `Files.Read.All`/`Sites.Read.All` | NV (background) | <https://learn.microsoft.com/graph/api/driveitem-list-children> | T1: list root children with `Sites.Selected`+read grant; expect 200. |
| Track changes | `GET /drives/{drive-id}/root/delta` | GA (v1.0) | Same as above | VS (delta returns latest state per item, not every intermediate change; timestamp tokens supported for OneDrive for Business/SharePoint) | <https://learn.microsoft.com/graph/api/driveitem-delta> | T2: modify a file, call delta with saved token, confirm item appears once with new eTag. |
| Change notifications | `POST /subscriptions` on a drive root | GA | Same | VS (driveItem subscription max lifetime 42,300 minutes; notifications carry IDs only, use delta to fetch changes) | <https://learn.microsoft.com/graph/api/resources/change-notifications-api-overview> | Not needed for pilot (requires a public HTTPS endpoint – avoid; use scheduled delta instead). |
| Read file bytes | `GET /drives/{drive-id}/items/{item-id}/content` (302 redirect to download URL) | GA | Same | NV (background) | <https://learn.microsoft.com/graph/api/driveitem-get-content> | T3: download a fictional .docx; compare SHA-256 with uploaded copy. |
| Read encrypted file content | Same | Unknown for app-only | App cannot open label-encrypted content unless it has usage rights / super-user | NV – community reports say Graph needs decryption rights | <https://learn.microsoft.com/purview/encryption-sensitivity-labels> | T4: upload a file labelled with an encrypting test label; confirm the app receives ciphertext/unusable bytes and logs "encrypted – not analysed" without failing. |
| Item version identity | `eTag`, `cTag` on driveItem | GA | Same | NV (background) | <https://learn.microsoft.com/graph/api/resources/driveitem> | T5: edit file content → both change; rename only → eTag changes, cTag unchanged (expected; confirm). |

### C.2 Retrieving existing labels

| Operation | API | Status | Permissions | Verification | Link | Pilot test |
|---|---|---|---|---|---|---|
| Read label(s) on a file | `POST /drives/{drive-id}/items/{item-id}/extractSensitivityLabels` | GA (v1.0 page exists) | Application least privileged: `Files.Read.All` (higher: `Files.ReadWrite.All`, `Sites.Read.All`, `Sites.ReadWrite.All`). Page also states "your app must have the necessary container type permissions" (SharePoint Embedded wording) | VS. Errors: `fileDoubleKeyEncrypted`, `fileDecryptionNotSupported`, 423 Locked. Not listed as metered. **[2026-12-03] Full page read (ms.date 2024-04-04):** no `*.Selected` scope listed; 423 codes also include **`fileDecryptionDeferred`**; `assignmentMethod` = standard/privileged/auto; not supported for SharePoint Embedded. | <https://learn.microsoft.com/graph/api/driveitem-extractsensitivitylabels?view=graph-rest-1.0> | **T6 (critical): whether `extractSensitivityLabels` works with only `Sites.Selected` + site read grant is UNVERIFIED.** The v1.0 page lists `Files.Read.All` as least privileged. Test with `Sites.Selected` only; if 403, record it and decide (see E.4). |
| Response shape | `extractSensitivityLabelsResult` → `labels[]` of `sensitivityLabelAssignment` (`sensitivityLabelId`, `assignmentMethod`, `tenantId`) | GA | – | **[2026-12-03] Verified (full page):** `{"value":{"labels":[…]}}`; may contain several labels and other tenants' labels. Fixture and parser now match. | <https://learn.microsoft.com/graph/api/resources/extractsensitivitylabelsresult?view=graph-rest-1.0> | T7: compare live response to `MockGraphConnector` fixture; fix mock if fields differ. |
| Supported file types | **[2026-12-03]** Official list (Learn *Enable sensitivity labels for files in SharePoint and OneDrive*, ms.date 2026-12-01): Word .doc .docx .docm .dot .dotx .dotm; Excel .xls .xlt .xla .xlc .xlm .xlw .xlsx .xltx .xlsm .xltm .xlam .xlsb; PowerPoint .ppt .pot .pps .ppa .pptx .ppsx .ppsxm .potx .ppam .pptm .potm .ppsm; PDF only after `Set-SPOTenant -EnableSensitivityLabelforPDF $true` | GA | – | Verified (full page) | <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-onedrive-files> | T8: run against .docx, .xlsx, .pptx, .pdf, .doc, .txt; record per-type result. |
| Alternative: label column on list item | `GET /drives/{id}/items/{id}/listItem?$expand=fields` (sensitivity label field, display name) | Unknown | Same | NV | – | T9: optional; do not depend on it. |
| List the tenant's labels | `GET /security/informationProtection/sensitivityLabels` (app) or `/users/{id}/security/informationProtection/sensitivityLabels` | **[2026-12-03] Beta only** – the v1.0 URL redirects to the beta page | `InformationProtectionPolicy.Read.All` (application, admin consent) | VS that beta exists; v1.0 status NV. Old `informationProtection/policy/labels` is deprecated. | <https://learn.microsoft.com/graph/api/security-informationprotection-list-sensitivitylabels> | T10: do **not** call in pilot. Instead, the compliance admin exports label names/GUIDs with `Get-Label` (Security & Compliance PowerShell) and enters them in the local label-mapping table. |

### C.3 Applying labels (out of scope now; for section G)

| Operation | API | Status | Requirements | Verification | Link |
|---|---|---|---|---|---|
| Apply/change/remove label on a file | `POST /drives/{drive-id}/items/{item-id}/assignSensitivityLabel` body: `sensitivityLabelId`, `assignmentMethod` (e.g., `standard`, `privileged`), `justificationText` (optional; required when downgrading/removing) | GA (v1.0 page exists) | **Metered** and **protected** API. Must enable metered APIs (link the app to an Azure subscription via a `Microsoft.GraphServices/accounts` resource) else **402 Payment Required**; protected-API request form required. Container-type permissions note on page. | VS. Price on metered list: **USD 0.00185 per call** (VS). Returns **202 Accepted**, empty body; asynchronous; can return 423 Locked (VS). Whether a `Location` monitor header is returned: NV. | <https://learn.microsoft.com/graph/api/driveitem-assignsensitivitylabel?view=graph-rest-1.0>, <https://learn.microsoft.com/graph/metered-api-list>, <https://learn.microsoft.com/graph/metered-api-setup> |
| Metered APIs in national clouds | – | Not available in national clouds (incl. GCC via worldwide endpoint) | – | VS | <https://learn.microsoft.com/graph/metered-api-overview> |
| Evaluation mode | Limited free calls per month then 402 | GA | Dev/eval only | VS | <https://learn.microsoft.com/graph/metered-api-setup> |
| Label on encrypted file | – | Unknown | Community: Graph needs decryption rights; "unsupported feature" error reported when IRM disabled | NV (community) | – |
| Fabric item labels via API | Fabric/Power BI admin REST APIs | GA (per Fabric blog "Sensitivity labels in Fabric for public APIs – Generally Available") | Fabric admin | NV detail | <https://learn.microsoft.com/fabric/governance/information-protection> |

### C.4 Permissions (Microsoft Graph, application)

| Permission | What it allows | Status | Verification | Link |
|---|---|---|---|---|
| `Sites.Selected` | Nothing until an explicit per-site grant is made (`POST /sites/{site-id}/permissions`) | GA | VS ("the application still can't access any target site collection" until granted) | <https://learn.microsoft.com/graph/permissions-selected-overview> |
| `Lists.SelectedOperations.Selected` | Access to specific **lists/libraries** after `POST /sites/{site-id}/lists/{list-id}/permissions` | Exists; **list-level enforcement reliability UNVERIFIED** | **[2026-12-03]** list-post-permissions is **v1.0** (ms.date 2026-06-05; caller least privileged Sites.ReadWrite.All). VS that scope and endpoint exist ("You can only use this method to create a new application permission"). Community reports (2024–2025) said list-level grants did not restrict as expected / "in rollout phase". | <https://learn.microsoft.com/graph/api/list-post-permissions> |
| `ListItems.SelectedOperations.Selected` | Specific list items/folders/files | Exists | VS (overview) | <https://learn.microsoft.com/graph/permissions-selected-overview> |
| `Files.SelectedOperations.Selected` | Specific files or library folders (folder grant covers all files inside) | Exists | VS | Same |
| `Files.Read.All` / `Sites.Read.All` | **All** files/sites in the tenant | GA | NV | <https://learn.microsoft.com/graph/permissions-reference> |
| `Sites.FullControl.All` | Needed (by the granting admin tool, not by our app) to create site/list grants | GA | VS (community + SharePoint doc wording) | <https://learn.microsoft.com/graph/api/site-post-permissions> |
| Roles for site grants | `read`, `write`, `owner`(?), `fullcontrol` | **[2026-12-03] Resolved:** current Learn overview (ms.date 2024-11-07) lists **read, write, owner, fullcontrol**; `manage` appears only in the 2022 blog | Verified (full page) | Same + <https://devblogs.microsoft.com/microsoft365dev/updates-on-controlling-app-specific-access-on-specific-sharepoint-sites-sites-selected/> |
| Property name | `grantedToIdentitiesV2` (`grantedToIdentities` marked deprecated) | GA | VS | <https://learn.microsoft.com/graph/api/site-post-permissions> |

### C.5 Licensing

| Feature | Requirement found | Status | Verification |
|---|---|---|---|
| Read files / extract labels via Graph | No extra Microsoft charge identified (standard Graph); `extractSensitivityLabels` not on metered list | – | VS (absence from metered list excerpt) |
| `assignSensitivityLabel` | Pay-as-you-go via Azure subscription, USD 0.00185/call | GA | VS – <https://learn.microsoft.com/graph/metered-api-list> |
| Service-side auto-labeling | Microsoft 365 E5/A5/G5, E5 Compliance, E5 Information Protection & Governance add-on (per community list); E5 Security does **not** include it | – | NV – confirm in <https://learn.microsoft.com/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-365-security-compliance-licensing-guidance> |
| Default library label | Conflicting community claims (E3 vs E5 vs Syntex/SharePoint Advanced Management in 2023) | Unknown | NV – check same licensing guidance |
| Conditional Access for workload identities | **Workload Identities Premium** required to create/modify CA policies for service principals; listed at USD 3 per workload identity/month; managed identities not eligible | GA | VS – <https://learn.microsoft.com/entra/identity/conditional-access/workload-identity>, <https://learn.microsoft.com/entra/workload-id/workload-identities-faqs> |
| Fabric labels | Conflicting statements (Power BI Pro/PPU + Purview license; AIP P1/P2; M365 E3/E5) | Unknown | NV – <https://learn.microsoft.com/fabric/governance/information-protection> |

### C.6 Key limitations

1. `Sites.Selected` is **site-collection** scoped. Library-level restriction relies on `Lists.SelectedOperations.Selected`, whose enforcement must be proven in T11/T12 (section E).
2. `extractSensitivityLabels` least-privileged application permission documented as `Files.Read.All` (tenant-wide). Whether `Sites.Selected` suffices is **untested**.
3. App-only access cannot read encrypted file content without usage rights; the app must degrade gracefully.
4. Labels applied before "sensitivity labels for Office files in SharePoint and OneDrive" was enabled are not supported by SharePoint processing; the feature only applies to newly uploaded/edited files (VS – <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-onedrive-files>).
5. Libraries with IRM enabled cannot use a default sensitivity label (VS).
6. Community report (unverified): Graph search does not evaluate `Sites.Selected` in app-only scenarios – do not use Search API in the pilot.

---

## D. Architecture boundary

### D.1 Principle

Microsoft-specific behaviour lives **only** in connector implementations. The core workflow (policy rules, inference, review queues, decision audit, stale detection) consumes a neutral `Connector` interface and never imports Graph types.

```
+-------------------------- Core (Microsoft-agnostic) ---------------------------+
| PolicyCompiler -> Rules (clause-traceable) -> InferenceEngine -> Proposal      |
|   RulesEngine (default, deterministic) | LocalModelEngine (Ollama, 127.0.0.1)  |
| ReviewQueue (Data Champion / Data Steward) -> Decision (human-confirmed)       |
| DecisionAudit (policy version, rule id, item_version, existing label)          |
| StaleDetector (hash/eTag, existing label, policy version)                      |
| Storage: local SQLite                                                          |
+------------------------------------^------------------------------------------+
                                     | Connector interface (neutral types)
         +---------------------------+---------------------------+
         |                           |                           |
 LocalFolderConnector        MockGraphConnector          GraphConnector (future)
 (files on disk)             (local manifest: driveItem   (Microsoft Graph,
                              JSON + extractSensitivity-   read-only in pilot)
                              Labels shape; label GUIDs
                              -> org levels via mapping)
```

### D.2 `Connector` interface

| Method | Returns | Read-only pilot behaviour | `GraphConnector` mapping (future) |
|---|---|---|---|
| `list_items()` | list of neutral items (external_id, name, path, size, modified) | Implemented | **[2026-12-03] implemented in `gtcc/graph.py`:** `GET /drives/{drive-id}/root/children` + `@odata.nextLink` (library root only; folders skipped) |
| `read_content(id)` | `bytes` (read-only); raises `AccessDenied` / `SourceError` | Implemented | `GET /drives/{drive-id}/items/{item-id}/content` |
| `read_label(id)` | neutral `label_result`: `labeled` \| `unlabeled` \| `unsupported` \| `extraction_failed` \| `access_denied` \| `foreign_label_only` \| `error` (+ `label_id`, `assignment_method`, `code`, `http_status`, `request_id`). The service adds `unmapped` via the customer mapping table. **Only `unlabeled` means "no label".** | Implemented | `POST .../extractSensitivityLabels` (only for documented extensions) |
| `item_version(id)` | `{version: eTag, content_tag: cTag, hash: sha256 \| None}` | Implemented | `GET /drives/{d}/items/{id}` + local SHA-256 |
| `apply_label(item, label_id, justification, expected_version)` | – | **Raises `ReadOnlyViolation`** in all connectors in the current build | Future: `POST .../assignSensitivityLabel` behind approval gate (section G) |

### D.3 Rules that the implementation must keep

1. Every proposal requires a human confirmation; no automatic acceptance.
2. Scans never call `apply_label`.
3. A decision is **stale** if any of: content SHA-256 changed (`content_changed`); label status/GUID/level changed (`existing_label_changed`); eTag or cTag changed (`item_version_changed`); access lost (`access_revoked`); item gone (`item_missing`); policy version changed.
4. Label mapping (`org_level <-> label_guid`) is a configuration table owned by the customer's compliance team, versioned, and part of the decision audit.
5. `LocalModelEngine` binds to `127.0.0.1` only; no remote inference endpoints are configurable.
6. Logs contain item IDs, hashes, rule IDs and decisions — never document text, extracted text, prompts or policy text excerpts.
7. `MockGraphConnector` fixtures should be regenerated from the real response shape after pilot test T7.

---

## E. Pilot steps (read-only, one library, test tenant)

### E.0 Roles needed (role names: Verified (search excerpt) / background)

| Step | Minimum role (Microsoft Entra / Microsoft 365) | Notes |
|---|---|---|
| Create app registration | Application Developer (if user app creation is restricted) or Application Administrator / Cloud Application Administrator | Background, not re-verified |
| Grant admin consent for **Microsoft Graph application permissions** | **Privileged Role Administrator** (or Global Administrator) | VS: Cloud Application Administrator / Application Administrator **cannot** consent to Microsoft Graph app roles – <https://learn.microsoft.com/entra/identity/enterprise-apps/grant-admin-consent> |
| Create site/list permission grant (`POST /sites/{id}/permissions`) | SharePoint Administrator (or Global Admin) using a separate admin tool/app that holds `Sites.FullControl.All` | VS (community + doc wording); confirm |
| Create test site, library, upload fictional files | SharePoint Administrator / site owner | – |
| Publish test sensitivity labels, enable labels for SharePoint/OneDrive files | Compliance Administrator or Information Protection Administrator (Purview); SharePoint Administrator for `Set-SPOTenant` | Background, not re-verified |
| Review sign-in and audit logs | Security Reader / Reports Reader / Global Reader; Purview Audit: Audit Reader | Background |
| Disable service principal | Cloud Application Administrator (minimum) | VS – <https://learn.microsoft.com/entra/identity/enterprise-apps/deactivate-app-registration> |

### E.1 Environment and prerequisites

1. Customer provides a **test tenant** (or isolated test environment) and a named tenant administrator contact.
2. Licenses: users who label test files need a license that includes sensitivity labels (e.g., Microsoft 365 E3/E5 or equivalent). Auto-labeling comparisons need E5-level (see C.5). Record the exact SKUs in the pilot record.
3. Compliance admin creates 3–5 **test labels** that mirror the org levels (e.g., Public, Internal, Confidential, Confidential-Encrypted, Secret) and publishes them to the test users.
4. Enable sensitivity labels for Office files in SharePoint/OneDrive (Purview portal, or `Set-SPOTenant -EnableAIPIntegration $true`; check `(Get-SPOTenant).EnableAIPIntegration`; ~15 minutes to apply) (VS – <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-onedrive-files>).
5. SharePoint admin creates a **dedicated site** `/sites/ClassificationPilot` with **one** library `PilotDocs`. Optionally a second site `/sites/PilotNegative` with one file (for negative tests).
6. Upload fictional bilingual files (.docx, .xlsx, .pptx, .pdf, .txt, one legacy .doc). Label some manually, leave some unlabelled, apply one encrypting label to one file.
7. Compliance admin exports label names and GUIDs (`Connect-IPPSSession; Get-Label | Select DisplayName, Guid, Priority`) and gives them to the pilot team for the label-mapping table.

### E.2 App registration

1. Entra admin center → App registrations → New registration.
   - Name: `ClassificationCompanion-Pilot-ReadOnly`.
   - Supported account types: **Single tenant**.
   - No redirect URI (daemon/app-only).
2. Certificates & secrets → **Upload certificate** (public key `.cer`). Do **not** create a client secret.
   - Generate the key pair on the pilot host; keep private key in Windows certificate store (non-exportable) or Azure Key Vault (option 2).
   - Validity ≤ 90 days for the pilot.
3. Record Application (client) ID, Directory (tenant) ID, certificate thumbprint.
4. Owners: two named people from the customer, not the vendor.
5. App instance property lock: relevant mainly for multitenant apps; newer apps get it by default (VS – <https://learn.microsoft.com/entra/identity-platform/howto-configure-app-instance-property-locks>). For a single-tenant app, confirm the setting is on; it does no harm.
6. Option 2 (Azure VM in customer tenant): prefer a **managed identity** (no credential to store). Note: managed identities are not eligible for Conditional Access for workload identities (VS). Graph app-role assignment to a managed identity is done via PowerShell/Graph, not the portal (background, not re-verified).

### E.3 Least-privilege API permissions

Preferred order:

| Option | Permission(s) on the app | Grant | Effective scope | Use when |
|---|---|---|---|---|
| **A (preferred)** | `Lists.SelectedOperations.Selected` (Application) | `POST /sites/{site-id}/lists/{list-id}/permissions` role `read` | One library | If T11/T12 prove list-level enforcement and T6 proves labels can be read |
| **B (fallback)** | `Sites.Selected` (Application) | `POST /sites/{site-id}/permissions` role `read` | Whole dedicated site (compensate: site has only one library) | If option A fails T11/T12 |
| C (only if T6 fails for A and B) | `Files.Read.All` (Application) | Admin consent only | **Entire tenant** | Only in a test tenant with no real data, with written risk acceptance; never in production |

Steps:

1. App registration → API permissions → Add → Microsoft Graph → Application permissions → add **only** `Sites.Selected` (option B) or `Lists.SelectedOperations.Selected` (option A). Remove the default delegated `User.Read` (not needed).
2. Privileged Role Administrator clicks **Grant admin consent** (E.4).
3. SharePoint admin creates the resource grant using an admin tool (e.g., Graph Explorer or PowerShell signed in with `Sites.FullControl.All`):

   Site-level (option B):
   ```http
   POST https://graph.microsoft.com/v1.0/sites/{site-id}/permissions
   Content-Type: application/json

   {
     "roles": ["read"],
     "grantedToIdentitiesV2": [
       { "application": { "id": "<client-id>", "displayName": "ClassificationCompanion-Pilot-ReadOnly" } }
     ]
   }
   ```
   List-level (option A) – **[2026-12-03] v1.0 confirmed** (list-post-permissions, ms.date 2026-06-05):
   ```http
   POST https://graph.microsoft.com/v1.0/sites/{site-id}/lists/{list-id}/permissions
   Content-Type: application/json

   {
     "roles": ["read"],
     "grantedToV2": { "application": { "id": "<client-id>", "displayName": "ClassificationCompanion-Pilot-ReadOnly" } }
   }
   ```
4. Record the returned permission `id` in the pilot record (needed for revocation).
5. Find IDs: `GET /v1.0/sites/{tenant}.sharepoint.com:/sites/ClassificationPilot` → site id; `GET /v1.0/sites/{site-id}/lists?$filter=displayName eq 'PilotDocs'` → list id; `GET /v1.0/sites/{site-id}/drives` → drive id.
6. **Role is `read`.** Never `write`, `owner`, or `fullcontrol` in the read-only pilot.

### E.4 Admin consent

1. Privileged Role Administrator: Entra admin center → App registrations → the app → API permissions → **Grant admin consent for {tenant}**. Note: granting via App registrations revokes earlier tenant-wide grants for that app (VS).
2. Verify: Enterprise applications → the app → Permissions shows only the intended permission.
3. If T6 shows `extractSensitivityLabels` requires `Files.Read.All`, **stop** and choose: (a) skip label reading in the pilot (content-only), (b) accept option C in the test tenant with written sign-off, or (c) read the label via list item fields (T9) if it works with the selected scope.

### E.5 Limiting to the approved library

| Can be restricted at library level? | How | Compensating control if not |
|---|---|---|
| Possibly (option A) | `Lists.SelectedOperations.Selected` + list grant | Dedicated site with exactly one library (option B) |
| Not by `Sites.Selected` | Site-collection scope only | Dedicated site; no other libraries; no subsites; no sharing of other content into it |
| Not by `Files.Read.All` | Tenant-wide | Test tenant only, no real data, short certificate lifetime, CA for workload identity (if licensed) |
| App-side scope | `scope` config in the app pinned to `drive-id`; connector refuses any other drive | Always on (defence in depth, not a security boundary) |
| Network/location | Conditional Access for workload identities: allow token issuance only from the pilot host's egress IP | Requires Workload Identities Premium (VS) |

### E.6 Connecting read-only

1. Configure the app: `python -m gtcc add-graph-collection --name … --config pilot_collection.json` with `{tenant_id, client_id, site_id, drive_id, credential:{type: certificate, key_path, thumbprint} | {type: secret_env}}`. Secrets are rejected in the config file and never stored in the database.
2. Token request: `POST https://login.microsoftonline.com/{tenant-id}/oauth2/v2.0/token` with `client_assertion` (certificate), scope `https://graph.microsoft.com/.default`.
3. Run `list_items` (recursive) → `read_label` → `item_version` → `read_content` for each item. Before any of this, run the boundary probe `tools/tenant_probe.py`, then the platform run `tools/pilot_scan.py` (section H; `docs/TENANT_ADMIN_HANDOFF.md`). Store only IDs, hashes, label GUIDs, rule results, decisions in SQLite.
4. Throttling: honour `Retry-After` on 429/503.

### E.7 Verifying effective scope (negative tests)

| # | Test | Expected | Evidence to keep |
|---|---|---|---|
| T11 | `GET /sites/{negative-site-id}/drives` | **403** (options A/B) | Response + request-id |
| T12 | (Option A) `GET /sites/{pilot-site-id}/lists/{other-list-id}/items` (e.g., Site Pages) | **403** | Same |
| T13 | `PUT /drives/{drive-id}/root:/probe.txt:/content` | **403** (read role) | Same |
| T14 | `POST .../assignSensitivityLabel` | **403** or **402** (no metered billing) – either proves no write | Same |
| T15 | `GET /users` | **403** (no directory permission) | Same |
| T16 | Decode the access token (locally, offline) – `roles` claim contains only the selected scope | Only `Sites.Selected` or `Lists.SelectedOperations.Selected` | Screenshot of claim list (no token stored) |
| T17 | Entra admin center → Sign-in logs → **Service principal sign-ins** filtered by app id | Sign-ins only from pilot host IP | Export |
| T18 | Purview Audit (Standard) search for the app's activity (FileAccessed/FileDownloaded by app) | Only pilot library items | Export |
| T6 | `extractSensitivityLabels` under the chosen option | 200 with label, or 403 → decision per E.4 step 3 | Same |

---

## F. Where service, storage and inference run

### F.1 By deployment option

| Component | Option 1: customer-managed Windows VM/server on-prem | Option 2: VM/container in customer Azure subscription (customer tenant, chosen region) | Option 3: workstation pilot |
|---|---|---|---|
| App service/UI | On-prem VM, bound to localhost or internal network | Azure VM/container, private network, no public IP | Analyst workstation, localhost only |
| Storage (SQLite) | Local encrypted disk (BitLocker) | Managed disk with encryption; customer key optional | BitLocker workstation disk |
| Inference | `RulesEngine` in-process; optional Ollama on `127.0.0.1` | Same, inside the VM/container | Same |
| Credential | Cert in Windows store (non-exportable) | **Managed identity** preferred, or cert in Key Vault | Cert in user store (short-lived) |
| Processing outside Microsoft 365 service boundary | Yes: file bytes downloaded to on-prem host | Yes: file bytes processed in customer Azure (outside M365 service boundary, inside customer tenant/subscription) | Yes: file bytes on an endpoint (highest risk) |
| Best for | Strict residency | Scale, managed identity, logs in Azure Monitor | Short demo with fictional data only |

In every option, file content leaves the Microsoft 365 service boundary to the customer-controlled host. That is the data flow the customer must approve.

### F.2 Required Microsoft network flows (read-only pilot)

| Destination | Purpose | Port |
|---|---|---|
| `login.microsoftonline.com` | Token issuance | 443 |
| `graph.microsoft.com` | Graph API | 443 |
| `{tenant}.sharepoint.com` | Download URLs returned by `/content` redirects | 443 |
| CRL/OCSP endpoints for Microsoft certificates (e.g., `*.digicert.com`, `crl.microsoft.com`, `oneocsp.microsoft.com`) | TLS revocation checking | 80/443 |

Background, not re-verified: the authoritative list is the Microsoft 365 URL/IP web service, updated monthly with 30 days' notice for additions (VS) – <https://learn.microsoft.com/microsoft-365/enterprise/urls-and-ip-address-ranges>, <https://learn.microsoft.com/microsoft-365/enterprise/microsoft-365-ip-web-service> (`https://endpoints.office.com/endpoints/worldwide?clientrequestid=<guid>`). Whether `graph.microsoft.com` appears in that list was not confirmed – allowlist it explicitly.

No other outbound destinations are required. In particular: **no AI/LLM API endpoints, no vendor telemetry, no package registries at runtime.**

### F.3 Preventing content leaving the approved environment

1. No external AI endpoints in code or config; `LocalModelEngine` accepts only `127.0.0.1`/`::1` URLs.
2. Ollama: bind `OLLAMA_HOST=127.0.0.1:11434`; pre-load models offline; block Ollama's outbound traffic.
3. Disable telemetry: the app ships no telemetry; do not install crash reporters or analytics SDKs; for Ollama and any other local runtime, do not rely on settings alone — prove no outbound traffic with F.4 (block its process outbound in the firewall); Windows diagnostic data per customer policy.
4. Logs exclude content: only IDs, hashes, rule IDs, decisions.
5. Egress allowlist: host firewall default-deny outbound + allow F.2 destinations (via proxy if used).
6. Policy text and prompts stay in local SQLite; backups follow customer policy.

### F.4 Verifying with outbound monitoring (Windows)

1. Windows Defender Firewall default-deny outbound:
   ```powershell
   Set-NetFirewallProfile -Profile Domain,Private,Public -DefaultOutboundAction Block
   New-NetFirewallRule -DisplayName "CC Graph" -Direction Outbound -Action Allow -Program "C:\CC\python.exe" -RemoteAddress <resolved/allowlisted ranges> -Protocol TCP -RemotePort 443
   ```
   (Firewall rules cannot match FQDNs directly; prefer an outbound proxy with FQDN allowlist, or use Microsoft 365 IP ranges from the web service.)
2. Live connections: `Get-NetTCPConnection -State Established | Where-Object OwningProcess -in (Get-Process python,ollama).Id | Select RemoteAddress,RemotePort,OwningProcess`.
3. Resource Monitor → Network tab, filter by process.
4. Packet capture: `pktmon start --capture --comp nics --pkt-size 0 -f C:\temp\cc.etl` … `pktmon stop`; `pktmon etl2pcap C:\temp\cc.etl` → open in Wireshark; check DNS queries and SNI only to allowlisted names.
5. Sysmon Event ID 3 (NetworkConnect) for the app and Ollama processes; Event ID 22 (DNS query).
6. Proxy logs: only F.2 FQDNs from the pilot host.
7. Ollama check: from another host, `Test-NetConnection <pilot-host> -Port 11434` must fail.
8. Run for the full pilot duration; attach summary to pilot record.

---

## G. Later write-back pilot (not in current build)

### G.1 Approval gate (all required before enabling)

1. Written sign-off from data owner, compliance lead and tenant admin.
2. Change ticket with scope (site, library, max items), dates, rollback owner.
3. **Separate app registration** `ClassificationCompanion-Pilot-Write` (keep read-only app unchanged), or a documented permission upgrade.
4. Grant `write` role on the site/list (no `fullcontrol`).
5. Metered API billing enabled: `Microsoft.GraphServices/accounts` resource linked to the write app in the customer's Azure subscription (needs subscription Contributor + app owner) (VS); protected-API access request approved.
6. Cost cap: budget alert in Azure Cost Management (USD 0.00185 per call, VS).

### G.2 Write rules

1. Use only existing customer labels; mapping table `org_level ↔ label_guid` signed off.
2. **Never downgrade** without a reviewer-entered justification; pass it as `justificationText` (required when downgrading/removing – VS).
3. `assignmentMethod`: use `standard` for confirmed human decisions; `privileged` only with explicit approval (it is intended to override; semantics: background, not re-verified).
4. Encrypted labels: applying an encrypting label changes access for everyone; removing/downgrading one may require rights the app lacks. Pilot only with non-encrypting labels first.
5. Concurrency:
   1. Re-read `eTag` and existing label immediately before writing; abort if different from the decision's recorded version (stale).
   2. Call `assignSensitivityLabel` (202 Accepted, async).
   3. Poll `extractSensitivityLabels` until the new label appears or timeout; then record result.
6. Native auto-labeling conflicts: since April 2026 (GA per Purview "What's new", VS; MC1249431/RM558342 via mirrors), auto-labeling policies for SharePoint/OneDrive can be configured to **override manually applied labels and remove labels**. Older guidance ("auto-labeling never overrides manual labels") is outdated. Before write-back, the compliance admin must list active auto-labeling policies on the pilot site and either exclude the site or document precedence. Library default labels do not override manually applied labels (VS).
7. Audit record per write: item id, before label, after label, before/after eTag, decision id, policy version, reviewer, timestamp, Graph `request-id`/`client-request-id`.

### G.3 Rollback

1. For each audit record, re-apply the "before" label with justification "rollback {ticket}".
2. If "before" was no label, removal is required (justification required).
3. Limits: if the before/after label involves encryption, rollback may fail or change access; DKE files are not supported (VS error codes). Such items need manual handling by a label super-user.
4. Verify via `extractSensitivityLabels` and keep evidence.

### G.4 Access revocation (both apps)

1. Delete site/list grant: `DELETE /sites/{site-id}/permissions/{permission-id}` (or `/lists/{list-id}/permissions/{id}`).
2. Revoke admin consent: Enterprise applications → app → Permissions → review/revoke; or remove the app role assignment via Graph (`DELETE /servicePrincipals/{id}/appRoleAssignments/{id}`).
3. Disable the service principal: `accountEnabled = false` (stops app-only access; needs Cloud Application Administrator, VS).
4. Remove the certificate from the app registration; delete the private key from the host/Key Vault.
5. Delete the `Microsoft.GraphServices/accounts` billing link.
6. Verify: token request fails (`AADSTS7000112` or similar – background), and a Graph call returns 401/403. Check sign-in logs show failures only.
7. Delete the app registration after the retention period.

---

## H. Checks that still require a real tenant (status 2026-12-03, session 2)

**Session 2 (2026-12-03, base `f29308b`).** No tenant was configured (`evidence/2026-12-03/tenant_availability_session2.txt`), so **no check below ran against Microsoft 365.** Added: nested-folder scanning (H17), a platform-level pilot runner (H18), and browser sign-in (H14). All were rehearsed against simulated services. Admin steps to unblock everything: **`docs/TENANT_ADMIN_HANDOFF.md`**.

Full procedure, dependencies (D1–D7) and pass criteria: `docs/VALIDATION_REPORT_2026-12-03.md` §5. Boundary and label checks run with `tools/tenant_probe.py`, which writes evidence JSON with HTTP status, request-id and the decoded token claims (signature dropped). It refuses to run if the token carries a tenant-wide role, unless `--allow-tenant-wide` is given with explicit authorization.

Provenance: **LIVE** = real Microsoft service / real model; **SIMULATED** = `tests/fake_graph.py` on loopback; **MOCK** = manifest fixture. All checks ran 2026-12-03 in the session's cloud container (Linux, Python 3.13, no tenant).

| # | Check | Docs finding 2026-12-03 | Done so far (provenance, evidence) | Status | Remaining dependency |
|---|---|---|---|---|---|
| H1 | `extractSensitivityLabels` under `Sites.Selected` / `Lists.SelectedOperations.Selected` (T6) | Least privileged still `Files.Read.All`; no Selected scope listed (not conclusive: list-children/get-content pages also omit them) | Probe rows `label_approved_labeled`, `label_nested_labeled` (SIMULATED self-test passes for site and list grants) | **Blocked** — site-scoped and library-scoped label reading both **not yet run** | D1–D5; handoff §1–4 |
| H2 | List-level enforcement of `Lists.SelectedOperations.Selected` (T11/T12) | Grant POST is v1.0; enforcement not documentable | Probe rows `drive_sibling_list`, `item_sibling_content`, `label_sibling` expect 403. Leak detection proven SIMULATED (`tests/test_tenant_probe.py`) | **Blocked** | D1–D4 |
| H3 | Site grant role names | **Resolved by docs:** read / write / owner / fullcontrol | — | **Closed (docs)** | — |
| H4 | Real response shape vs fixture (T7) | Documented shape read in full; fixture and fake now use it | `test_documented_shape_and_tenant_filter` (MOCK) | **Blocked** for the live comparison | D1–D5 |
| H5 | Per-type extraction (T8) | **Official type list found** and coded (`LABEL_EXTENSIONS`); other types → `unsupported`, no call | `test_list_follows_paging_and_labels` (SIMULATED) | Docs **closed**; live spot-check **Blocked** | D1–D5 |
| H6 | Encrypted / DKE files (T4) | DKE files can't be processed by SPO; 423 codes incl. `fileDecryptionDeferred` | Encrypted-readable-label + DKE + 403 outcomes all distinct from unlabeled (MOCK + SIMULATED) | **Blocked** (live) | D1–D5 |
| H7 | eTag/cTag semantics on label-only change (T5) | Not documented precisely | Staleness on eTag-only change proven MOCK (`test_label_change_without_content_change_invalidates_decision`) | **Blocked** | D1–D4, D6 |
| H8 | Sign-in log and Purview audit evidence (T17/T18) | — | — | **Blocked** | D1 |
| H9 | Outbound monitoring during Graph sync | — | Local model + app: only 127.0.0.1 observed (LIVE local, `strace_*.txt`) | Local **Pass**; Graph sync **Blocked**; customer **Pending** | D1–D4; customer |
| H10 | Auto-labeling override of confirmed labels | Replace-label / remove options documented (ms.date 2026-12-01) | — | **Blocked** (write-back out of scope) | separate authorization |
| H11 | `assignSensitivityLabel` completion | **Docs:** 202 + `Location` monitor URL | — | Docs **closed**; behaviour out of scope | separate authorization |
| H12 | Licensing assigned in tenant | — | — | **Blocked** | D1 |
| H13 | Label list endpoint v1.0? | **Resolved by docs: beta only.** Keep `Get-Label` export → mapping table | Mapping table + human resolution (MOCK + LOCAL UI) | **Closed (docs)** | — |
| H14 | Entra: live sign-in, role assignment, denial without role | App roles in `roles` claim (docs) | Backend validation with locally signed RS256 tokens (SIMULATED, `tests/test_auth.py`). **Session 2:** browser sign-in (auth code + PKCE, `web/auth.js`) driven in Chromium against a simulated IdP: Steward allowed, Champion refused on decide, no-role and unprovisioned users refused, forged redirect rejected (`tests/test_entra_browser.py`) | **Blocked** (live) | D1, D7; handoff §2C |
| H15 | Throttling 429/Retry-After, no duplicates | Honour Retry-After; else backoff | `test_429_honours_retry_after_without_duplicates`, service scan under throttling (SIMULATED) | **Pass (simulated only)** | live not planned |
| H17 | Nested folders in the approved library | — | Recursive listing with paging, depth limit and denied-subfolder recording (SIMULATED, `TestNestedFolders`) | **Pass (simulated)**; live **Blocked** | handoff `/Finance/2026/nested.docx` |
| H18 | Live scan through the platform: label → mapped level, decision and mapping in audit, label-only change invalidates, unlabeled vs. unextractable, downgrade needs reason | — | `tools/pilot_scan.py self-test` 5/5 + recheck pass (SIMULATED, `pilot_scan_selftest.json`, `tests/test_pilot_scan.py`) | **Blocked** (live) | a probe pass first; handoff §4 step 2 |
| H16 | Real configured local model | — | `qwen2.5:3b-instruct` Q4_K_M via Ollama 0.40.19: pipeline 16/16 vs expectations fixed before the run; model alone 10/14 (downgrades caught by rules cross-check) (LIVE local) | **Pass** | — |

---

## Official links used (checked via search excerpt on 2026-12-01; **all Learn links re-fetched in full on 2026-12-03**, see `evidence/2026-12-03/doc_verification.json`; devblogs links not reachable on 2026-12-03)

- driveItem assignSensitivityLabel: <https://learn.microsoft.com/graph/api/driveitem-assignsensitivitylabel?view=graph-rest-1.0>
- driveItem extractSensitivityLabels: <https://learn.microsoft.com/graph/api/driveitem-extractsensitivitylabels?view=graph-rest-1.0>
- Metered API list / setup / overview: <https://learn.microsoft.com/graph/metered-api-list>, <https://learn.microsoft.com/graph/metered-api-setup>, <https://learn.microsoft.com/graph/metered-api-overview>
- Selected permissions overview: <https://learn.microsoft.com/graph/permissions-selected-overview>
- Site permissions POST: <https://learn.microsoft.com/graph/api/site-post-permissions>
- List permissions POST: <https://learn.microsoft.com/graph/api/list-post-permissions>
- Sites.Selected updates (2022): <https://devblogs.microsoft.com/microsoft365dev/updates-on-controlling-app-specific-access-on-specific-sharepoint-sites-sites-selected/>
- Delegated Sites.Selected (2024): <https://devblogs.microsoft.com/microsoft365dev/sharepoint-now-supports-delegated-sites-selected-authentication/>
- Sensitivity labels list (**beta only**, confirmed 2026-12-03): <https://learn.microsoft.com/graph/api/security-informationprotection-list-sensitivitylabels>
- Delta: <https://learn.microsoft.com/graph/api/driveitem-delta>
- Change notifications: <https://learn.microsoft.com/graph/api/resources/change-notifications-api-overview>
- Grant admin consent: <https://learn.microsoft.com/entra/identity/enterprise-apps/grant-admin-consent>
- CA for workload identities: <https://learn.microsoft.com/entra/identity/conditional-access/workload-identity>
- Workload ID FAQ: <https://learn.microsoft.com/entra/workload-id/workload-identities-faqs>
- App instance property lock: <https://learn.microsoft.com/entra/identity-platform/howto-configure-app-instance-property-locks>
- Deactivate app registration: <https://learn.microsoft.com/entra/identity/enterprise-apps/deactivate-app-registration>
- Auto-labeling: <https://learn.microsoft.com/purview/apply-sensitivity-label-automatically>
- Default library label: <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-default-label>
- Labels in SharePoint/OneDrive files: <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-onedrive-files>
- Encryption with labels: <https://learn.microsoft.com/purview/encryption-sensitivity-labels>
- Saudi Arabia National ID SIT: <https://learn.microsoft.com/purview/sit-defn-saudi-arabia-national-id>
- Purview What's new: <https://learn.microsoft.com/purview/whats-new>
- Fabric information protection: <https://learn.microsoft.com/fabric/governance/information-protection>
- M365 URLs and IP ranges: <https://learn.microsoft.com/microsoft-365/enterprise/urls-and-ip-address-ranges>
- **Added 2026-12-03:** throttling <https://learn.microsoft.com/graph/throttling>; SharePoint throttling <https://learn.microsoft.com/sharepoint/dev/general-development/how-to-avoid-getting-throttled-or-blocked-in-sharepoint-online>; permissions reference <https://learn.microsoft.com/graph/permissions-reference>; list permissions POST (v1.0) <https://learn.microsoft.com/graph/api/list-post-permissions>; DKE <https://learn.microsoft.com/purview/double-key-encryption>; client credentials <https://learn.microsoft.com/entra/identity-platform/v2-oauth2-client-creds-grant-flow>; certificate credentials <https://learn.microsoft.com/entra/identity-platform/certificate-credentials>; app roles <https://learn.microsoft.com/entra/identity-platform/howto-add-app-roles-in-apps>; access token claims <https://learn.microsoft.com/entra/identity-platform/access-token-claims-reference>; Graph changelog RSS <https://developer.microsoft.com/en-us/graph/changelog/rss>
