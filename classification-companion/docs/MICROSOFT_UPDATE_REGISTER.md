# Microsoft Update Register

**Last full review:** 2026-12-03 (full-page re-fetch of every Learn link; previous: 2026-12-01, search excerpts)
**Purpose:** track official Microsoft sources that can change what the Classification Companion's Microsoft connector can do (read content, read labels, apply labels, permissions, licensing, Fabric/catalog), and record announced changes and unverified claims.

> **ملخص بالعربية:** يسجّل هذا المستند المصادر الرسمية من Microsoft التي يجب مراقبتها (وثائق Microsoft Learn، سجل تغييرات Microsoft Graph، خارطة طريق Microsoft 365، مركز الرسائل، مدونات المنتجات)، وما الذي تؤثر عليه في المنتج (قراءة المحتوى، قراءة الوسوم، تطبيق الوسوم، الصلاحيات، الترخيص، Fabric والكتالوج)، وحالة كل منها بتاريخ 2026-12-01، والإجراء الموصى به. يتضمن قسمًا للتغييرات المُعلنة والادعاءات غير المُتحقق منها (مثل الإعلان عن إيقاف Microsoft Purview Data Governance والانتقال إلى OneLake catalog)، وطريقة إعادة التحقق عند الطلب وشهريًا بواسطة سكربت يقرأ الصفحات وموجزات RSS العامة فقط ولا يلمس بيانات العملاء أو واجهات المستأجر. هذا الفحص للمصادر العامة منفصل تمامًا عن معالجة بيانات العملاء.

---

## 0. Verification method and limits

**2026-12-03:** every official Learn page below was fetched **in full** and read as text, through the session proxy, from a cloud container whose network allows `learn.microsoft.com`, `developer.microsoft.com`, `techcommunity.microsoft.com` and `www.microsoft.com`. Metadata per URL (HTTP status, final URL, `ms.date`, title) is in `evidence/2026-12-03/doc_verification.json`. No page copies are stored in the repository. Results:
- `devblogs.microsoft.com`: **not reachable** (proxy 403).
- The techcommunity post: fetched, but it renders client-side, so its content **could not be read**.
- The Graph changelog and its RSS feed: **reachable**.

Rows confirmed in full are marked **VF 2026-12-03**, with the page's `ms.date`.

**2026-12-01 (original):**

- `learn.microsoft.com` and `developer.microsoft.com` could **not** be fetched directly from the research environment (DNS/proxy block). Plain `curl` to learn.microsoft.com is also blocked there.
- Claims below marked **VS** were seen in **search-engine excerpts of the official page** on 2026-12-01; the full page was not read.
- Claims seen only on third-party sites (blogs, Message Center mirrors such as mc.merill.net, forums) are marked **UNVERIFIED** with the reason.
- Re-run section 3 from a network that can reach these hosts before relying on any item for a customer decision.

Product capability codes: **RC** read content · **RL** read labels · **AL** apply labels · **PM** permissions · **LI** licensing · **FC** Fabric/catalog.

---

## 1. Sources to monitor

| # | Official source (URL) | What it covers | Last verified | Affects | Current status found (2026-12-01) | Recommended action on material change |
|---|---|---|---|---|---|---|
| 1 | <https://learn.microsoft.com/graph/api/driveitem-extractsensitivitylabels?view=graph-rest-1.0> | Reading labels on files | **VF 2026-12-03** (ms.date 2024-04-04) | RL, PM | v1.0. App least privileged `Files.Read.All` (higher: Files.ReadWrite.All, Sites.Read.All, Sites.ReadWrite.All); **no Selected scope listed**. 423 codes `fileDoubleKeyEncrypted`, `fileDecryptionNotSupported`, **`fileDecryptionDeferred` (new)**. `assignmentMethod` standard/privileged/auto. Not for SharePoint Embedded. Not metered | If least-privileged permission changes (e.g., `Sites.Selected` added), update guide E.3/E.4 and re-run pilot test T6 |
| 2 | <https://learn.microsoft.com/graph/api/driveitem-assignsensitivitylabel?view=graph-rest-1.0> | Applying labels | **VF 2026-12-03** (ms.date 2026-04-09) | AL, LI | v1.0; metered + protected; 202 Accepted empty body + **`Location` monitor header**, async; `justificationText` required for downgrade/removal; 423 possible | Any change to billing, permissions, async contract → update guide section G before any write-back pilot |
| 3 | <https://learn.microsoft.com/graph/metered-api-list> | Metered API prices | 2026-12-01 (VS) | AL, LI | SharePoint/OneDrive `assignSensitivityLabel` USD 0.00185 per call; Teams export APIs no longer metered from 2025-08-25 | Price change → update cost estimate and budget alert |
| 4 | <https://learn.microsoft.com/graph/metered-api-setup>, <https://learn.microsoft.com/graph/metered-api-overview> | How to enable billing | 2026-12-01 (VS) | AL, LI | `Microsoft.GraphServices/accounts` resource linked to app; 402 if missing; eval mode limited; not in national clouds | Update approval gate checklist (guide G.1) |
| 5 | <https://learn.microsoft.com/graph/permissions-selected-overview> | `Sites.Selected`, `Lists/ListItems/Files.SelectedOperations.Selected` | **VF 2026-12-03** (ms.date 2024-11-07) | PM, RC | Scopes exist; consent + grant + token scope all required; roles **read/write/owner/fullcontrol**; list/item grants break inheritance | If list-level behaviour or role names change → update guide E.3/E.5, re-run T11/T12 |
| 6 | <https://learn.microsoft.com/graph/api/site-post-permissions>, <https://learn.microsoft.com/graph/api/list-post-permissions> | Grant calls | **VF 2026-12-03** (site 2024-04-04; list **2026-06-05**) | PM | Site POST needs Sites.FullControl.All; `grantedToIdentitiesV2`. **List POST is on v1.0** (least privileged Sites.ReadWrite.All) | If list permissions reach/leave v1.0 → update grant commands |
| 7 | <https://learn.microsoft.com/graph/api/security-informationprotection-list-sensitivitylabels> | Listing tenant labels | **VF 2026-12-03** | RL | **Beta only** — the v1.0 URL redirects to beta; old `informationProtection/policy/labels` deprecated | If v1.0 confirmed → optionally replace manual `Get-Label` export |
| 8 | Graph changelog <https://developer.microsoft.com/graph/changelog> (RSS button on page) and <https://learn.microsoft.com/graph/whats-new-overview> | All Graph API changes | **Reachable 2026-12-03**; RSS confirmed at <https://developer.microsoft.com/en-us/graph/changelog/rss>; whats-new-overview ms.date 2026-11-17 | RC, RL, AL, PM | Reachable; add the RSS URL to the watcher | Filter for: driveItem, sensitivityLabel, informationProtection, permissions, Sites.Selected |
| 9 | <https://learn.microsoft.com/purview/whats-new> | Purview feature changes | 2026-12-01 (VS) | RL, AL, LI | April 2026 GA: SharePoint/OneDrive auto-labeling new flow (apply or remove; override manual labels). Aug 2026: simulation mode/Insights; adaptive scopes >100 sites. June 2026: per-policy review pages | Override/remove changes → re-check guide G.2 rule 6 (conflicts) |
| 10 | <https://learn.microsoft.com/purview/apply-sensitivity-label-automatically> | Auto-labeling behaviour, precedence | 2026-12-01 (VS, partial) | AL | Table: replacing lower-priority manual label "Yes (configurable)" for auto-labeling policies | Re-read before write-back pilot |
| 11 | <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-onedrive-files> | Labels for files in SharePoint/OneDrive | **VF 2026-12-03** (ms.date 2026-12-01) | RL, AL | Must be enabled; **official supported type list** (Word/Excel/PowerPoint families; PDF needs `Set-SPOTenant -EnableSensitivityLabelforPDF $true`) — coded as `LABEL_EXTENSIONS` | Update prerequisites |
| 12 | <https://learn.microsoft.com/purview/sensitivity-labels-sharepoint-default-label> | Default library label | 2026-12-01 (VS) | AL, LI | IRM libraries can't use default; encryption-with-expiry and DKE labels excluded; licensing not seen | Update native-comparison table |
| 13 | Microsoft 365 licensing guidance for security & compliance <https://learn.microsoft.com/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-365-security-compliance-licensing-guidance> | Which SKUs include which Purview features | **Not verified** 2026-12-01 | LI | Community-only statements (see section 2) | Confirm before quoting licensing to a customer |
| 14 | <https://learn.microsoft.com/entra/identity/conditional-access/workload-identity>, <https://learn.microsoft.com/entra/workload-id/workload-identities-faqs> | CA for service principals | 2026-12-01 (VS) | PM, LI | Workload Identities Premium required to create/modify; USD 3/workload identity/month; managed identities not eligible | Update guide E.5 |
| 15 | <https://learn.microsoft.com/entra/identity/enterprise-apps/grant-admin-consent> | Who can consent | 2026-12-01 (VS) | PM | Privileged Role Admin needed for Graph application permissions; Cloud App Admin/App Admin cannot | Update role table guide E.0 |
| 16 | <https://learn.microsoft.com/entra/identity-platform/howto-configure-app-instance-property-locks> | App instance lock | 2026-12-01 (VS) | PM | Enabled by default for new apps (Message Center MC1300584 via mirror) | Low impact |
| 17 | <https://learn.microsoft.com/fabric/governance/information-protection> | Labels on Fabric items | 2026-12-01 (VS, partial) | FC, LI | Manual labeling on all Fabric items; inheritance; protection policies; licensing statements conflict | Out of pilot scope; track |
| 18 | <https://techcommunity.microsoft.com/blog/analyticsonazure/from-purview-data-governance-to-the-fabric-onelake-catalog/4573422> | Purview Data Governance → OneLake catalog | 2026-12-01 (search excerpt of intro only) | FC | Official post exists (dated 2026-11-13 per search); details not read | See section 2, item 1 |
| 19 | Microsoft 365 Roadmap <https://www.microsoft.com/microsoft-365/roadmap> ; RSS `https://www.microsoft.com/en-us/microsoft-365/RoadmapFeatureRSS/` | Upcoming features | RSS URL from Microsoft forum reply (2021) – **not fetched** | All | UNVERIFIED (not fetched) | Filter for Purview, Information Protection, SharePoint, Graph |
| 20 | Microsoft 365 Message Center (tenant admin center, Service health → Message center) | Tenant-specific announcements | Not accessible (needs tenant) | All | Mirrors used: MC1249431, MC1481315, MC1280564, MC713037, MC939918 | Customer admin to forward relevant MC posts |
| 21 | <https://learn.microsoft.com/information-protection/develop/version-release-history> | MIP SDK versions/support | 2026-12-01 (VS) | RL (future SDK use) | 1.17 listed with date 2026-12-04 (likely end of support); 1.18 line exists (1.18.124, 2026-04-30); 1.14 out of support 2025-07-05 | If MIP SDK adopted later, use latest 1.18.x |
| 22 | <https://learn.microsoft.com/microsoft-365/enterprise/microsoft-365-ip-web-service> | Endpoints | 2026-12-01 (VS) | Network | Monthly updates; 30 days notice for additions | Refresh egress allowlist monthly |
| 23 | <https://devblogs.microsoft.com/microsoft365dev/> | Graph/SharePoint developer announcements | 2026-12-01 (search only) | PM, RC | 2022 & 2024 Sites.Selected posts seen; a 2025-11-24 post surfaced but not read | Read new posts tagged SharePoint/Graph |

---

## 2. Announced changes and unverified claims

| # | Product / feature | Claim | Official announcement URL | Effective date | Affected customers | Status | Impact on our product |
|---|---|---|---|---|---|---|---|
| 1 | Microsoft Purview **Data Governance** (Unified Catalog, Data Map, workflows, classic Azure Purview governance) | Retirement announced; governance for Fabric data moves to **OneLake catalog**; maintenance mode until end of support | <https://techcommunity.microsoft.com/blog/analyticsonazure/from-purview-data-governance-to-the-fabric-onelake-catalog/4573422> (only intro excerpt seen) | Announced 2026-11-12; end of support 2027-11-12 — **dates from third-party sources only** | Customers using Purview Data Map / Unified Catalog | **Announced change — PARTIALLY VERIFIED.** Official post exists; dates, scope (whether Data Map is named) and customer impact are UNVERIFIED (official page not reachable on 2026-12-01; third-party sources disagree on scope) | Low for pilot (we do not use catalog classifications). Do not build catalog integration. Sensitivity labels / DLP reported as unaffected (third-party). |
| 2 | Purview Unified Catalog glossary migration tool | GA rollout cancelled | MC1280564 (seen via mc.merill.net mirror) | – | Unified Catalog customers | UNVERIFIED (official Message Center not reachable) | None |
| 3 | Classic Microsoft Purview **compliance** portal | Retired 2024-11-14 to 2024-12-14; moved to new Purview portal | MC939918 / MC807798 (mirror); <https://learn.microsoft.com/purview/purview-portal> | Completed Dec 2024 | All | Background, mirror-sourced; portal doc VS | Use new portal paths in all instructions |
| 4 | Classic Microsoft Purview **governance** portal | Features "relocated or retired" in Purview portal | <https://learn.microsoft.com/purview/purview-portal> | **No date found** | Data governance users | UNVERIFIED — no dated official notice found | None |
| 5 | DSPM classic / DSPM for AI classic experiences | Retire by 2026-12-31 (starting 2026-11-30) | MC1481315 (mirror, published 2026-09-28) | 2026-11-30 → 2026-12-31 | Purview DSPM users | UNVERIFIED (mirror only) | None |
| 6 | **AIP Unified Labeling add-in for Office** | Retired April 2024 (MC: 2024-04-11); disablement completed by early 2025; replaced by built-in Office labeling | <https://learn.microsoft.com/office365/servicedescriptions/azure-information-protection>, <https://learn.microsoft.com/purview/about-infoprotect-client>, MC713037 | April 2024 (retired); disablement end date varies across MC revisions (Dec 2024 / Feb 2025) | AIP add-in users | **Completed change — VS** for retirement; exact disablement end date UNVERIFIED | None (we never depended on it) |
| 7 | AIP unified labeling **client** | Replaced by **Microsoft Purview Information Protection client** | <https://learn.microsoft.com/purview/about-infoprotect-client> | Completed | Windows clients | VS | None |
| 8 | **MIP SDK** | 1.17 support date 2026-12-04 shown in history table; 1.18 available | <https://learn.microsoft.com/information-protection/develop/version-release-history> | 2026-12-04 (meaning of column unconfirmed) | SDK integrators | VS (table excerpt); interpretation UNVERIFIED | Only if SDK adopted later: start on 1.18.x |
| 9 | Graph **sensitivity label listing** (`security/informationProtection/sensitivityLabels`) v1.0 | Moved to v1.0? | <https://learn.microsoft.com/graph/api/security-informationprotection-list-sensitivitylabels> | – | API callers | **Resolved 2026-12-03: beta only** (v1.0 URL redirects to beta); old `informationProtection/policy/labels` deprecated | Use `Get-Label` export instead |
| 10 | `extractSensitivityLabels` / `assignSensitivityLabel` on v1.0 | Both have v1.0 reference pages | URLs in table rows 1–2 | – | API callers | VS (pages exist on v1.0) | Use v1.0 in future `GraphConnector` |
| 11 | **Auto-labeling override/remove manual labels** for SharePoint/OneDrive | Admins can override manually applied labels and remove labels (Word, Excel, PowerPoint, PDF) | <https://learn.microsoft.com/purview/whats-new> (VS); MC1249431, RM558342 (mirrors) | Preview March 2026; GA April 2026 | Tenants with auto-labeling licences | **GA — VS (What's new excerpt)**; option names UNVERIFIED | High for write-back: confirmed labels could be overwritten by native policy; add to approval gate |
| 12 | **Lists.SelectedOperations.Selected** list-level enforcement | Works as documented | <https://learn.microsoft.com/graph/permissions-selected-overview> | – | App developers | Scope exists (VF 2026-12-03); grant POST on v1.0; enforcement **UNVERIFIED** — only a tenant test can settle it (`tools/tenant_probe.py --grant list`, row `drive_sibling_list` must be 403) | Test before relying on it |
| 13 | Teams export APIs no longer metered | From 2025-08-25 | <https://learn.microsoft.com/graph/metered-api-faq> (VS excerpt) | 2025-08-25 | Teams export users | VS | None; confirms `assignSensitivityLabel` still metered |
| 14 | App Instance Lock on by default for new apps | – | MC1300584 (mirror) | 2025 (month per mirror: June) | All tenants | UNVERIFIED (mirror only) | None |
| 15 | Fabric "Information Protection for Fabric items" licensing | – | <https://learn.microsoft.com/fabric/governance/information-protection> | – | Fabric customers | UNVERIFIED — conflicting statements | None for pilot |

Rule applied: any retirement/migration/renaming claim stays **UNVERIFIED** unless the exact feature, official URL, effective date, and affected customers are all confirmed on an official page.

---

## 3. How to recheck on demand

> **Separation:** this check reads only **public** Microsoft web pages and RSS feeds. It never uses customer credentials, never calls tenant APIs (`graph.microsoft.com`, `login.microsoftonline.com`, `*.sharepoint.com`), and never touches customer data. Run it from a machine that is **not** the pilot host, or as a separate process with its own network rule.

### 3.1 Manual checklist (about 45 minutes)

1. Open each URL in section 1, read the "Permissions", "Request body", "Response", "Limitations" sections, and note the page's `ms.date`/"Last updated" date.
2. Graph changelog: filter by **Files**, **Sites and lists**, **Security** (information protection), **Identity and access** since last review date.
3. Purview What's new: read entries since last review; search page for "sensitivity label", "auto-labeling", "SharePoint", "retire".
4. Microsoft 365 Roadmap: filter Products = Microsoft Purview, SharePoint, Microsoft Graph; Status = Rolling out / Launched.
5. Ask the customer tenant admin for Message Center posts tagged Microsoft Purview / SharePoint / Entra since last review.
6. Fabric/OneLake: check the Tech Community analytics blog and Fabric governance docs for the Purview Data Governance retirement post updates.
7. Update section 1 "Last verified" and "Current status", add any new rows to section 2, and record the reviewer name and date in section 5.

### 3.2 Script outline (Python, public sources only)

Save as `tools/ms_public_watch.py` only when the team decides to adopt it (not created by this document).

```python
"""Public-source watcher. Fetches ONLY public Microsoft pages/RSS, hashes them,
and diffs against the previous run. Never touches tenant APIs or customer data."""
import hashlib, json, pathlib, sys, urllib.request, datetime

FORBIDDEN_HOSTS = ("graph.microsoft.com", "login.microsoftonline.com", "sharepoint.com")
SOURCES = {
    "graph_changelog_rss": "https://developer.microsoft.com/en-us/graph/changelog/rss",  # confirmed reachable 2026-12-03
    "m365_roadmap_rss":    "https://www.microsoft.com/en-us/microsoft-365/RoadmapFeatureRSS/",
    "purview_whats_new":   "https://learn.microsoft.com/en-us/purview/whats-new",
    "extract_labels":      "https://learn.microsoft.com/en-us/graph/api/driveitem-extractsensitivitylabels?view=graph-rest-1.0",
    "assign_label":        "https://learn.microsoft.com/en-us/graph/api/driveitem-assignsensitivitylabel?view=graph-rest-1.0",
    "metered_list":        "https://learn.microsoft.com/en-us/graph/metered-api-list",
    "selected_perms":      "https://learn.microsoft.com/en-us/graph/permissions-selected-overview",
    "list_labels":         "https://learn.microsoft.com/en-us/graph/api/security-informationprotection-list-sensitivitylabels?view=graph-rest-1.0",
    "fabric_infoprot":     "https://learn.microsoft.com/en-us/fabric/governance/information-protection",
}
KEYWORDS = ["retire", "deprecat", "beta", "v1.0", "metered", "Sites.Selected",
            "SelectedOperations", "sensitivity label", "assignSensitivityLabel",
            "extractSensitivityLabels", "OneLake catalog", "Unified Catalog"]

STATE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "ms_watch_state")
STATE.mkdir(exist_ok=True)

def fetch(url):
    assert not any(h in url for h in FORBIDDEN_HOSTS), "tenant API host not allowed"
    req = urllib.request.Request(url, headers={"User-Agent": "public-doc-watcher"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()

report = {"run": datetime.datetime.utcnow().isoformat() + "Z", "changes": [], "errors": []}
for name, url in SOURCES.items():
    try:
        body = fetch(url)
    except Exception as e:                       # record, do not guess
        report["errors"].append({"source": name, "url": url, "error": str(e)})
        continue
    digest = hashlib.sha256(body).hexdigest()
    prev = STATE / f"{name}.sha256"
    old = prev.read_text() if prev.exists() else None
    if old != digest:
        text = body.decode("utf-8", "ignore")
        hits = [k for k in KEYWORDS if k.lower() in text.lower()]
        report["changes"].append({"source": name, "url": url, "keywords_present": hits})
        (STATE / f"{name}.html").write_bytes(body)  # keep latest copy for manual diff
        prev.write_text(digest)

out = STATE / f"report-{datetime.date.today()}.json"
out.write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
```

Notes:
- A hash change on a Learn page is often cosmetic. The script only tells a human **where to look**; a person updates this register.
- Unreachable sources are reported as errors, never filled in.
- For RSS feeds, an improvement is to parse `<item>` titles/dates and diff the item list rather than hashing the whole feed.

PowerShell equivalent (single source):
```powershell
$u = 'https://www.microsoft.com/en-us/microsoft-365/RoadmapFeatureRSS/'
$r = Invoke-WebRequest -Uri $u -UseBasicParsing
$h = (Get-FileHash -InputStream ([IO.MemoryStream]::new([Text.Encoding]::UTF8.GetBytes($r.Content))) -Algorithm SHA256).Hash
$prev = Get-Content .\ms_watch_state\roadmap.sha256 -ErrorAction SilentlyContinue
if ($h -ne $prev) { "CHANGED: $u"; $h | Set-Content .\ms_watch_state\roadmap.sha256 }
```

### 3.3 Run monthly (Windows Task Scheduler)

```powershell
$action  = New-ScheduledTaskAction -Execute 'C:\Python312\python.exe' `
           -Argument '-I C:\cc-watch\ms_public_watch.py C:\cc-watch\state' -WorkingDirectory 'C:\cc-watch'
$trigger = New-ScheduledTaskTrigger -Weekly -WeeksInterval 4 -DaysOfWeek Tuesday -At 9:17am
# Run under a low-privilege local account with no access to customer data or pilot credentials
Register-ScheduledTask -TaskName 'CC-MicrosoftPublicSourceWatch' -Action $action -Trigger $trigger `
  -User 'NT AUTHORITY\LOCAL SERVICE' -Description 'Public Microsoft docs/RSS watcher. No tenant access.'
```

(Task Scheduler has no native "monthly on the second Tuesday" via `New-ScheduledTaskTrigger`; every-4-weeks is used. Use the Task Scheduler UI for a true monthly trigger if preferred. Microsoft updates the M365 endpoint list at the start of each month, so the first week of the month is a good time.)

After each run: a named reviewer reads `report-*.json`, performs 3.1 steps for changed sources, and updates sections 1, 2 and 5.

---

## 4. Re-verification priorities

**Status of the 2026-12-01 list after the 2026-12-03 run:**
1. extract/assign full pages: **done.** See rows 1–2. Delegated rows were not needed.
2. Site grant roles: **done** (owner). List permissions on v1.0: **done** (yes).
3. Tech Community OneLake post: **not resolved.** The page renders client-side. Read it in a browser.
4. Licensing for auto-labeling and default library labels: **not resolved.** The licensing page was fetched (ms.date 2025-10-24) but not analysed for these SKUs.
5. Graph changelog RSS URL: **done.**

**Next run:** items 3–4; the devblogs posts, from a network that allows `devblogs.microsoft.com`; and a watch on `extractSensitivityLabels` for any `*.Selected` permission row.

Original list (2026-12-01):

1. Read the full v1.0 pages for `extractSensitivityLabels` and `assignSensitivityLabel` (permissions table incl. delegated rows, supported file types, `Location` header, `assignmentMethod` values).
2. Confirm site grant role names (`owner` vs `manage`) and whether list permissions are on v1.0.
3. Read the full Tech Community post on Purview Data Governance → OneLake catalog and record official dates/scope.
4. Confirm licensing guidance for auto-labeling and default library labels.
5. Get the exact Graph changelog RSS URL from the RSS button.

---

## 5. Review log

| Date | Reviewer | Scope | Method | Notes |
|---|---|---|---|---|
| 2026-12-01 | Research agent (M365 architecture/data governance) | Initial register | Search-engine excerpts of official pages; direct fetch of learn.microsoft.com and developer.microsoft.com blocked | All VS items need full-page confirmation; see section 4 |
| 2026-12-03 | Validation session (cloud container) | All Learn links in guide + register; Entra and throttling pages added | Full-page fetch via proxy; metadata in `evidence/2026-12-03/doc_verification.json` | Rows 1, 2, 5, 6, 7, 8, 11 updated; section 2 items 9, 12 updated; devblogs blocked; techcommunity unreadable |
| 2026-12-03 (session 2) | Validation session (cloud container) | No source re-fetch needed. Same-day review; the code now uses `GET /drives/{d}/items/{id}/children` (driveitem-list-children, checked 2026-12-03) for nested folders, and the Microsoft identity platform v2.0 authorize/token endpoints with PKCE for browser sign-in (v2-oauth2-auth-code-flow, **fetched in full 2026-12-03, ms.date 2026-01-09**: SPA redirect URI type enables CORS token redemption; `code_verifier` required when PKCE used) | — | Live tenant checks still Blocked (no tenant). See guide §H and `docs/TENANT_ADMIN_HANDOFF.md` |
