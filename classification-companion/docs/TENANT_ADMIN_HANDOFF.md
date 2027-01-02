# Administrator handoff: live label-reading test in a non-production tenant

**Purpose.** Prove, or disprove, that the platform can read Purview sensitivity labels in SharePoint Online with **only** a site-level (`Sites.Selected`) or library-level (`Lists.SelectedOperations.Selected`) permission, and that the same app is denied outside that boundary. **Status 2026-12-03: pending.** Not run, because no tenant is available (`evidence/2026-12-03/tenant_availability_session2.txt`). The Microsoft 365 Developer Program sandbox is not available to this account either (`tenant_availability_session4.txt`), so the test waits for a customer's or partner's non-production tenant. It stays pending until an authorized administrator runs it in a non-production tenant. Until then, all live checks are Blocked and the Purview integration is **not verified**.

**Who runs it, and where.** An authorized administrator of the non-production tenant runs **both** Selected-only configurations (site and library) from **their own workstation**. GreenTrust staff and the AI-assisted development session never receive certificates, keys, secrets or tokens, and never run against the tenant themselves. Only redacted evidence (§6) comes back.

**Rules**
- Non-production tenant only.
- Fictional files only.
- Do **not** grant `Files.Read.All`, `Sites.Read.All` or any other tenant-wide permission to the GTCC apps. **`Files.Read.All` has no approval** for this project, in any tenant. Requesting it would need a new, separate written authorization (see §5a).
- Nothing is written to SharePoint.
- Certificates, keys and secrets are created on, and stay on, the administrator's workstation in `pilot/`. That folder is git-ignored. Never paste them into chat, email, Git or evidence files. The tools record decoded token claims without the signature, never the token itself.
- Share **redacted** evidence only (§6). The redaction tool refuses to run if a file contains a token, a key or a secret field.

## 1. Tenant preparation (SharePoint/Purview admin, about 30 minutes)

1. **Enable labels for SharePoint files.** Run `Connect-SPOService …` then `Set-SPOTenant -EnableAIPIntegration $true`. This is a test tenant setting; allow up to an hour to take effect.
2. **Create and publish test labels.** Publish them to the uploading test user. Record each GUID with `Connect-IPPSSession; Get-Label | ft DisplayName,Guid`.
   - `GTCC Test Confidential` — no encryption.
   - `GTCC Test Internal` — no encryption.
   - Optional: `GTCC Test DKE` — Double Key Encryption, only if DKE is set up.
3. **Create sites and libraries.**
   - Site **A** `GTCC-Pilot-A` with libraries `PilotDocs` (approved) and `SiblingDocs`.
   - Site **B** `GTCC-Pilot-B` with one library.
4. **Upload fictional files** from `sample_data/documents/` and apply labels in the SharePoint UI:

| Library path | Source file | Label |
|---|---|---|
| `PilotDocs/labeled.docx` | `payroll_march_2026.docx` | GTCC Test Confidential |
| `PilotDocs/Finance/2026/nested.docx` | `legacy_finance_note.docx` | GTCC Test Confidential |
| `PilotDocs/unlabeled.docx` | `بيانات_الموظفين.docx` | none |
| `PilotDocs/protected-dke.docx` (optional) | any fictional .docx | GTCC Test DKE |
| `SiblingDocs/sibling.docx` | `payroll_march_2026.docx` | GTCC Test Confidential |
| Site B library: `other.docx` | any fictional .docx | none |

## 2. App registrations (Entra admin; consent needs Privileged Role Administrator)

**A. Connectors.** Create two apps, so each token carries exactly one Selected permission. Use certificate credentials. Remove the default `User.Read`. Grant admin consent.

| App | Application permission (Microsoft Graph) | Permission ID |
|---|---|---|
| `GTCC-Pilot-Site` | `Sites.Selected` | `883ea226-0bf2-4a8f-9f9d-92c9162a727d` |
| `GTCC-Pilot-List` | `Lists.SelectedOperations.Selected` | `23c5a9bd-d900-4ecf-be26-a0689755d9e5` |

Create the certificates on the workstation and upload each `.cer.pem` under **Certificates & secrets**:
```bash
mkdir -p pilot && for a in site list; do
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=GTCC-Pilot-$a" -keyout pilot/$a.key.pem -out pilot/$a.cer.pem
  openssl x509 -in pilot/$a.cer.pem -noout -fingerprint -sha1 | cut -d= -f2 | tr -d ':'   # thumbprint
done
```

**B. Resource grants (read only).** Use Graph Explorer signed in as a SharePoint admin. Graph Explorer needs delegated `Sites.FullControl.All` for this. That consent is the admin's tooling in the test tenant, not GTCC; revoke it when done. First find the IDs:
```http
GET  https://graph.microsoft.com/v1.0/sites/{tenant}.sharepoint.com:/sites/GTCC-Pilot-A        → siteA-id
GET  https://graph.microsoft.com/v1.0/sites/{siteA-id}/lists?$select=id,displayName            → PilotDocs list-id
GET  https://graph.microsoft.com/v1.0/sites/{siteA-id}/drives?$select=id,name                  → PilotDocs / SiblingDocs drive-ids
GET  https://graph.microsoft.com/v1.0/drives/{drive-id}/root/children  (and /root:/Finance/2026:/children)  → item ids
```
Then create the two grants:
```http
POST https://graph.microsoft.com/v1.0/sites/{siteA-id}/permissions
{"roles":["read"],"grantedToIdentitiesV2":[{"application":{"id":"<GTCC-Pilot-Site client id>","displayName":"GTCC-Pilot-Site"}}]}

POST https://graph.microsoft.com/v1.0/sites/{siteA-id}/lists/{PilotDocs-list-id}/permissions
{"roles":["read"],"grantedToV2":{"application":{"id":"<GTCC-Pilot-List client id>","displayName":"GTCC-Pilot-List"}}}
```
Keep both returned permission IDs; they're needed for cleanup.

**C. Browser sign-in.**

No company tenant? The sign-in, app-role and MFA part can run on its own in an isolated Entra tenant: [`ENTRA_TEST_TENANT_SETUP.md`](ENTRA_TEST_TENANT_SETUP.md). That tenant has no SharePoint, so the label pilot (§1–§2B) stays pending.

`GTCC-Pilot-API`:
1. Expose an API with `api://<api-app-id>` and scope `access_as_user`.
2. Add the app roles `GTCC.Admin`, `GTCC.Champion`, `GTCC.Steward`, `GTCC.Owner` and `GTCC.Auditor` (member type: Users/Groups).
3. In the manifest, set `requestedAccessTokenVersion: 2`.

`GTCC-Pilot-Web`:
1. Platform **Single-page application**, redirect URI `http://localhost:8765/`.
2. Delegated permission `GTCC-Pilot-API / access_as_user`, with admin consent.

Test users and role assignments, under Enterprise apps → GTCC-Pilot-API → Users and groups:

| Test user | App role |
|---|---|
| Steward | `GTCC.Steward` |
| Champion | `GTCC.Champion` |
| No role | none |

Record each user's object ID.

## 3. Values to supply

Put these in `pilot/` on the workstation. They hold identifiers only; nothing in them is a secret.

| File | Content |
|---|---|
| `pilot/probe_site.json`, `pilot/probe_list.json` | `{"tenant_id","client_id" (site or list app),"approved_site_id":siteA,"approved_drive_id":PilotDocs,"sibling_drive_id":SiblingDocs,"other_site_id":siteB,"other_drive_id":siteB library,"labeled_item_id","expected_label_id":Confidential GUID,"unlabeled_item_id","sibling_item_id","optional":{"nested_labeled_item_id","dke_item_id"}}` |
| `pilot/collection_site.json`, `pilot/collection_list.json` | `{"tenant_id","client_id","site_id":siteA,"drive_id":PilotDocs,"credential":{"type":"certificate","key_path":"pilot/<site\|list>.key.pem","thumbprint":"<hex>"}}` |
| `pilot/expect.json` | Use the template in the `tools/pilot_scan.py` docstring. Paths: `/labeled.docx`, `/Finance/2026/nested.docx`, `/unlabeled.docx`, `/protected-dke.docx`. If no DKE label exists, remove the `/protected-dke.docx` entry; the DKE check is then recorded as Blocked. `label_change` → `/labeled.docx` to the Internal GUID. `label_mapping` → Confidential GUID: `confidential`, Internal GUID: `internal`. |

## 4. Commands (workstation: Python 3.10+, `pip install cryptography msal`, outbound to `login.microsoftonline.com`, `graph.microsoft.com`, `{tenant}.sharepoint.com`)

```bash
D=evidence/$(date +%F); mkdir -p $D
# 1. Boundary + label probe, each with its own Selected-only app
python tools/tenant_probe.py --config pilot/probe_site.json --grant site --cert-key pilot/site.key.pem --cert-thumbprint <site-thumb> --out $D/probe_site.json
python tools/tenant_probe.py --config pilot/probe_list.json --grant list --cert-key pilot/list.key.pem --cert-thumbprint <list-thumb> --out $D/probe_list.json
# 2. Only for a configuration whose probe passed: scan through the platform
python tools/pilot_scan.py baseline --fresh --db data/pilot_site.sqlite3 --collection-config pilot/collection_site.json --expect pilot/expect.json --out $D/pilot_site_baseline.json
#    → in SharePoint change ONLY the label of PilotDocs/labeled.docx to "GTCC Test Internal" (no edit), wait ~2 minutes, then:
python tools/pilot_scan.py recheck --db data/pilot_site.sqlite3 --expect pilot/expect.json --out $D/pilot_site_recheck.json
#    (repeat both with data/pilot_list.sqlite3 and pilot/collection_list.json; reset the label to Confidential first)
# 3. Browser sign-in and backend roles
python -m gtcc --db data/pilot_site.sqlite3 provision-user --person u-steward-sara --oid <steward object id>
python -m gtcc --db data/pilot_site.sqlite3 provision-user --person u-champion --oid <champion object id>
python -m gtcc --db data/pilot_site.sqlite3 serve --auth entra --tenant-id <tid> --audience <api-app-id> --audience api://<api-app-id> \
       --spa-client-id <web-app-id> --api-scope api://<api-app-id>/access_as_user
#    open http://localhost:8765/: Steward can decide; Champion is refused on decide; the no-role user sees "no GreenTrust app role".
```

## 5. Pass criteria

| Check | Passes when |
|---|---|
| Site boundary | `probe_site.json` → `summary.file_access = pass`. That means site A 200, site B and its library 403. The sibling library is readable, which is expected for a site grant. |
| Library boundary | `probe_list.json` → `summary.file_access = pass`, **including `drive_sibling_list` / `item_sibling_content` = 403**. |
| Label reading in the same boundary | `summary.label_retrieval = pass`. `label_approved_labeled` and `label_nested_labeled` return the Confidential GUID; unlabeled returns `unlabeled`; DKE returns 423. If file access passes and labels fail, keep both results and **stop**. Do not add `Files.Read.All`. |
| Platform scan | Each item in `pilot_*_baseline.json` is `pass`. The nested file is present. DKE shows `extraction_failed`, not unlabeled. The downgrade guard, if present, shows `pass`. |
| Label-only change | `pilot_*_recheck.json`: `decision_invalidated.reasons` contains `existing_label_changed`, `new_label_after_rescan.outcome = pass`, and the audit trail shows mapping → decision → `decision_marked_stale`. |
| **Verified** | Only when one configuration passes **all** of the above. |

### 5a. If file access passes but label extraction fails: record both, then pause

This is a plausible outcome. Microsoft documents `extractSensitivityLabels` with `Files.Read.All` as the least-privileged permission, and documents nothing for `Sites.Selected` or `Lists.SelectedOperations.Selected`.

1. **Record both results, separately.** Keep the probe file as it is: `summary.file_access = pass` and `summary.label_retrieval = fail`, with each check's HTTP status, error code and request ID. Don't rerun until it "passes", and don't edit the JSON.
2. **Run both configurations anyway.** A failure under the site grant doesn't predict the library grant, or the other way round.
3. **Skip the platform scan** (`pilot_scan.py`) for a configuration whose label reading failed. It would only repeat the failure.
4. **Pause.** Send the redacted evidence (§6) and stop. **Do not** add `Files.Read.All`, `Sites.Read.All` or any other permission, not even briefly, and not even in the test tenant.
5. **What happens next is a decision for the project owner, not the administrator:**
   - continue the pilot as **content-only** (the platform classifies by content and marks existing labels as unavailable); or
   - raise a **new, written authorization request** for a time-boxed `Files.Read.All` test in the non-production tenant only, stating the exact app, tenant, dates and removal step. **There is no such approval today.**

The result is recorded in `docs/VALIDATION_REPORT_*.md` as "file access: pass; label reading under a Selected-only grant: fail", with request IDs. It is a finding about Microsoft's platform, not a defect to work around.

## 6. Redact, send back, then clean up

The raw `$D/*.json` files contain no tokens or secrets, but they do contain tenant, app, site, list, drive, item and label IDs and Graph request IDs. Redact them on the workstation before they leave it:

```bash
python tools/redact_evidence.py $D/*.json --out-dir $D/redacted
# writes $D/redacted/*.json and pilot/redaction_map.json (the map stays on this workstation)
```

- Every ID gets a consistent placeholder (`guid-001`, `drive-001`, `item-001`, `host-001.example`, `user-001@redacted.example`). The same value always gets the same placeholder across all files, so a reviewer can still see that the returned label equals the expected one and which call was refused.
- Public Microsoft constants stay readable: Graph's app ID and the two Selected permission IDs.
- The run **refuses** and writes nothing if a file contains a JWT, a PEM block or a field named like a secret.
- `pilot/redaction_map.json` maps placeholders back to real values. **Keep it on the workstation; never send or commit it.** Use it to quote a real Graph request ID if you open a Microsoft support case.

Send **only** `$D/redacted/*.json`, as an attachment or committed under `evidence/<date>/` on `claude/data-classification-companion-7va9tz`. Delete `$D` (unredacted) when the pilot is closed.

Cleanup:
- `DELETE /v1.0/sites/{siteA-id}/permissions/{id}` and `DELETE /v1.0/sites/{siteA-id}/lists/{list-id}/permissions/{id}`.
- Delete the test apps and certificates.
- Revoke Graph Explorer's `Sites.FullControl.All` consent.
