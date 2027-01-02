# Isolated CyberAbeer Entra test tenant: GreenTrust sign-in, app roles and MFA

**Purpose.** Set up an isolated Microsoft Entra tenant for one test: GreenTrust Classification Companion browser sign-in with Entra ID, app roles enforced by the GreenTrust server, and an **app-specific** Conditional Access policy that requires MFA. You collect live MFA evidence **before** password-only sign-in to GreenTrust is turned off.

**Status (2026-12-03): not started.** Nothing in this guide has been run. Every step that changes the tenant is yours to perform. Each one is marked **⏸ PAUSE**: stop there, check the result, and continue only when you decide to. The development session has no access to the tenant and doesn't need any.

**Scope and approvals**
- This tenant is for this test only. It holds no production, customer or employee data, and no real people: only the administrator, two emergency-access accounts and two synthetic test users.
- Your Azure Phase 1 approval covers this isolated test only. It does **not** cover the production CyberAbeer site or its Supabase sign-in, any customer tenant, or `Files.Read.All`, which **remains unapproved**.
- **Not covered: the Purview label pilot.** A tenant that has only Entra ID P1/P2 has no SharePoint Online and no sensitivity labels, so `docs/TENANT_ADMIN_HANDOFF.md` §1–§2B can't run here. The Purview pilot stays **pending** until a live Microsoft 365 test shows the expected label inside the approved SharePoint boundary, and a denial outside it, under the same Selected permission. Adding SharePoint licences to this tenant later would be a separate decision and a separate approval.

Facts below were checked against Microsoft Learn on 2026-12-03. Pages and dates are in §11.

---

## 0. What you need

| Item | Notes |
|---|---|
| A **new** personal Microsoft account (for example a new outlook.com address) used only for this tenant | Keeps the tenant separate from any work or production account |
| A phone with Microsoft Authenticator | For the administrator and both synthetic users (one app can hold several accounts) |
| Two strong sign-in methods for the emergency accounts | Microsoft recommends passkeys (FIDO2). Store their credentials offline. |
| The GreenTrust test host | Python 3.10+, this repository on branch `claude/data-classification-companion-7va9tz`, a browser on the same machine |
| A local notes file `pilot/entra_test.md` on the test host | Holds IDs only. `pilot/` is git-ignored. Never put passwords there. |

## 1. Create the isolated tenant ⏸ PAUSE before you start

Microsoft Learn says only paid customers can create a new workforce tenant from **Manage tenants**. Free and trial users are directed to the free Azure account sign-up instead.

**Route A (no paid Azure subscription).** Sign up for a free Azure account with the new Microsoft account. Sign-up creates a directory owned by that account. Microsoft's sign-up asks for identity verification; read the terms it shows you before you agree.

**Route B (you already have a paid subscription).** Sign in to <https://portal.azure.com>, then go to **Microsoft Entra ID → Overview → Manage tenants → Create**.
1. Choose **Microsoft Entra ID** (not Azure AD B2C), then **Next: Configuration**.
2. Organization name: `CyberAbeer GTCC Test`. Choose an unused initial domain, for example `cyberabeergtcctest`, which gives `cyberabeergtcctest.onmicrosoft.com`. Pick the country/region.
3. Select **Review + Create**, then **Create**. You become Global Administrator of the new tenant.

Then:
- Switch to the new tenant. Record its **Tenant ID** (**Entra ID → Overview**) and its `*.onmicrosoft.com` domain in `pilot/entra_test.md`.
- Expect an MFA prompt in the admin portals. Microsoft makes MFA mandatory for the Azure portal and the Entra admin center.

## 2. Emergency access accounts ⏸ PAUSE

Microsoft recommends at least two cloud-only emergency access accounts on the `*.onmicrosoft.com` domain. They are excluded from Conditional Access policies that block or restrict sign-in.

1. Go to **Entra ID → Users → New user**. Create `gtcc-breakglass1@<domain>` and `gtcc-breakglass2@<domain>`.
2. Assign each one the **Global Administrator** role and register a strong method (a passkey is recommended).
3. Store their credentials offline and away from the test host.

## 3. Licence: P2 trial for Conditional Access ⏸ PAUSE

- Conditional Access needs at least **Microsoft Entra ID P1**.
- Learn's *Get started with P1 or P2* page links only a **P2** trial. It doesn't document a P1-only trial.
- P2 includes every P1 capability, so a P2 trial is enough for this test.

1. Start the trial from the P2 trial link on that Learn page, signed in as the new tenant's Global Administrator.
2. **Record the trial length and seat count shown on the activation screen.** Learn doesn't state them, so don't rely on remembered numbers.
3. Assign the trial licence to the administrator and to both synthetic users (§4). Set each user's **Usage location** first, or the assignment fails.

If the trial is not offered to this tenant, stop and tell me what the screen says. **Don't buy anything** without a separate decision.

## 4. Two synthetic users ⏸ PAUSE

Go to **Entra ID → Users → New user → Create new user**.

| Display name | User principal name | Purpose | GreenTrust person | App role (assigned in §5A) |
|---|---|---|---|---|
| `GTCC Test Steward (synthetic)` | `gtcc.steward@<domain>` | MFA is enforced on this user first (stage 1) | `u-steward-sara` | `GTCC.Steward` |
| `GTCC Test Champion (synthetic)` | `gtcc.champion@<domain>` | Control user: password only until stage 2 | `u-champion` | `GTCC.Champion` |

- Let Entra generate the passwords. No mailbox, real name or phone number of a real person.
- For each user, record the **Object ID** (user → Overview) in `pilot/entra_test.md`.
- Check that **Microsoft Authenticator** is enabled for all users: **Entra ID → Authentication methods → Policies**.
- **Register MFA before any enforcement.** In a private browser window, sign in as each user at <https://aka.ms/mysecurityinfo>, change the temporary password, and add Microsoft Authenticator. Use the synthetic accounts only for this.

## 5. App registrations ⏸ PAUSE

Two registrations, both **single tenant** (*Accounts in this organizational directory only*). **Neither one has a client secret or a certificate.**

**Why there's no client secret.** GreenTrust's browser sign-in is a single-page application using the authorization code flow with PKCE. The browser holds no secret, and Entra won't accept one from a SPA. The GreenTrust server only validates tokens, using Entra's public signing keys. It never signs in as an app, so it needs no secret either.

If a secret is ever needed later, for example for the Graph connector in a tenant that has SharePoint:
- prefer a certificate;
- otherwise keep the secret only in the `GTCC_CLIENT_SECRET` environment variable on the GreenTrust test host;
- never put it in `pilot/*.json`, Git, chat or evidence. The config validator rejects secrets in config files, and the redaction tool refuses evidence that contains one.

### 5A. `GTCC-Pilot-API` (the resource the Conditional Access policy targets)

1. Go to **App registrations → New registration**. Name it `GTCC-Pilot-API` and choose single tenant. Leave **no redirect URI**. Select **Register** and record the **Application (client) ID**.
2. **Expose an API**:
   - Set the Application ID URI to `api://<API client ID>`.
   - Add a scope: name `access_as_user`, *Who can consent:* **Admins only**, admin consent display name `Access GreenTrust as the signed-in user`.
3. **App roles → Create app role.** For each value below, set *Allowed member types* to **Users/Groups** and enable the role:

   | Display name | Value (exactly) |
   |---|---|
   | GreenTrust Steward | `GTCC.Steward` |
   | GreenTrust Champion | `GTCC.Champion` |
   | GreenTrust Admin (optional) | `GTCC.Admin` |
   | GreenTrust Owner (optional) | `GTCC.Owner` |
   | GreenTrust Auditor (optional) | `GTCC.Auditor` |

4. **Manifest.** Set the access-token version to 2. GreenTrust only accepts v2.0 tokens (`iss = https://login.microsoftonline.com/<tenant>/v2.0`).
   - In the Microsoft Graph manifest format, set `"api": { "requestedAccessTokenVersion": 2 }`.
   - In the older format, set `"accessTokenAcceptedVersion": 2`.
   - Select **Save**.
5. **API permissions**: remove `User.Read`. This app calls nothing.
6. **Certificates & secrets**: add nothing.
7. Go to **Enterprise applications → GTCC-Pilot-API**:
   - **Properties → Assignment required? = Yes → Save.** Users not assigned to the app can't get a token for it.
   - **Users and groups → Add user/group.** Assign the steward to `GTCC.Steward` and the champion to `GTCC.Champion`.

### 5B. `GTCC-Pilot-Web` (the browser app)

1. Go to **App registrations → New registration**. Name it `GTCC-Pilot-Web` and choose single tenant.
2. Under **Redirect URI**, choose platform **Single-page application (SPA)** and enter exactly:

   ```
   http://localhost:8765/
   ```

   - This is the redirect URI GreenTrust sends. `web/auth.js` uses the address-bar origin plus `/`, and `serve` listens on port 8765 by default.
   - **Always open GreenTrust at `http://localhost:8765/`**, never at `http://127.0.0.1:8765/`. The `127.0.0.1` form would send a different redirect URI, and the portal doesn't accept `http://127.0.0.1` URIs anyway.
   - Entra accepts `http` only for `localhost`.
   - Don't register several localhost URIs that differ only by port. Entra ignores the port on localhost redirect URIs.
3. Record the **Application (client) ID**.
4. **Authentication** settings:
   - leave both implicit-grant boxes (access tokens, ID tokens) **unchecked**;
   - set *Allow public client flows* to **No**;
   - you don't need a front-channel logout URL. Sign-out returns to the same redirect URI.
5. **API permissions**:
   - remove `User.Read`;
   - **Add a permission → APIs my organization uses → GTCC-Pilot-API → Delegated → `access_as_user`**;
   - select **Grant admin consent for CyberAbeer GTCC Test**.
6. **Certificates & secrets**: add nothing.

## 6. GreenTrust test host: baseline with password-only sign-in ⏸ PAUSE

Use **only** the test host. These steps change nothing in the tenant.

```bash
cd classification-companion
git checkout claude/data-classification-companion-7va9tz && git pull
python -m gtcc --db data/entra_test.sqlite3 reset --with-sample-scan
python -m gtcc --db data/entra_test.sqlite3 provision-user --person u-steward-sara --oid <steward object ID>
python -m gtcc --db data/entra_test.sqlite3 provision-user --person u-champion     --oid <champion object ID>
python -m gtcc --db data/entra_test.sqlite3 serve --auth entra \
  --tenant-id <tenant ID> --audience <API client ID> --audience api://<API client ID> \
  --spa-client-id <Web client ID> --api-scope api://<API client ID>/access_as_user
```

- The first command creates a fictional database with an approved sample policy and a scanned mock library. The review queue then has items to decide.
- On this host, run `serve` **only** with `--auth entra`. In entra mode, the demo identity header is ignored, which is tested in `tests/test_auth.py`.

Open `http://localhost:8765/` in a private window. At this point both users sign in with a password only, if security defaults are off. Security defaults are covered in §7.

| Check | Expected |
|---|---|
| Steward signs in | Header shows *GTCC Test Steward (synthetic)*, role Data Steward. **Review Queue → Confirm** on `payroll_march_2026.docx` succeeds. |
| Champion signs in | Sees the queue. A decision is refused by the server (`role_champion_lacks_review.decide`). |
| Sign out | Returns to the sign-in screen |

## 7. App-specific Conditional Access policy in report-only mode ⏸ PAUSE

1. **Security defaults must be off** before Conditional Access can replace them. Go to **Entra ID → Overview → Properties → Manage security defaults → Disabled (not recommended) → Save**, and give the reason "Replacing with Conditional Access".
   - The admin portals still require MFA, because Microsoft enforces it for them.
   - Disabling security defaults removes their MFA for other apps in this tenant. For an isolated test tenant that is acceptable, but create the policy below straight away.
   - Optionally also enable Microsoft's *Require MFA for administrators* template, which is report-only first, then on.
2. Go to **Entra ID → Conditional Access → Policies → New policy**:

   | Setting | Value |
   |---|---|
   | Name | `GTCC-Pilot-API: require MFA` |
   | Users → Include | **Select users and groups → Users and groups → `GTCC Test Steward (synthetic)` only** (stage 1) |
   | Users → Exclude | `gtcc-breakglass1`, `gtcc-breakglass2` |
   | Target resources | **Resources (formerly cloud apps) → Include → Select resources → `GTCC-Pilot-API`**. Target the API, not the web app: Conditional Access applies to the resource being called, and a public client such as the SPA can't be selected. |
   | Conditions | none |
   | Grant | **Grant access → Require authentication strength → Multifactor authentication strength** |
   | Session | none |
   | Enable policy | **Report-only** |

3. Select **Create**.

**Report-only evidence**
1. In a fresh private window, sign in to GreenTrust as each user. Both still sign in with a password only.
2. Go to **Entra ID → Monitoring & health → Sign-in logs** (user sign-ins, interactive). Open each entry where the resource is `GTCC-Pilot-API`.
3. Check the **Report-only** tab:
   - steward: `GTCC-Pilot-API: require MFA` shows a report-only result other than *Not applied*, meaning the policy would have required MFA;
   - champion: *Not applied*, because the champion is not in scope.

## 8. Stage 1: enforce for the steward only and collect live MFA evidence ⏸ PAUSE

Switch the policy from **Report-only** to **On** and save. The steward is now the only account that needs MFA for GreenTrust. The champion stays password-only as the control. Use a fresh private window for each sign-in.

| # | Action | Expected in GreenTrust | Expected in the Entra sign-in log (resource `GTCC-Pilot-API`) |
|---|---|---|---|
| E1 | Steward signs in and **approves** the Authenticator prompt | Signed in as the steward. A **Confirm** in the Review Queue succeeds. | **Authentication Details**: Password succeeded, then the MFA method succeeded. *Authentication requirement*: **Multifactor authentication**. **Conditional Access** tab: `GTCC-Pilot-API: require MFA` = **Success**. |
| E2 | Steward signs in and **denies** (or ignores) the prompt | Not signed in. The sign-in screen shows a sign-in error and no token is issued. | Sign-in **failure**. Record the error code shown. The MFA step did not succeed. |
| E3 | Champion signs in (password only) | Signed in as the champion | *Authentication requirement*: **Single-factor authentication**. Policy **Not applied**. |
| E4 | GreenTrust audit: sign in as the steward and check the Review Queue decision history | The E1 decision is recorded for `Sara Steward (fictional)`, which is the person linked to the steward's object ID, at the E1 time | — |

**Export the evidence**
1. In **Sign-in logs**, select E1–E3, then **Download → JSON**. Save the file into `evidence/<date>/raw/` on the test host.
2. Run the redaction tool. It replaces the UPNs, tenant, object, app and correlation IDs, IP addresses and sign-in location, and keeps the MFA fields (`authenticationRequirement`, `authenticationDetails`, Conditional Access results):
   ```bash
   python tools/redact_evidence.py evidence/<date>/raw/*.json --out-dir evidence/<date>/entra_mfa
   ```
   The mapping back to real values stays in `pilot/redaction_map.json`. Never send or commit it.
3. Share `evidence/<date>/entra_mfa/*.json` and two screenshots: the E1 Conditional Access tab, and the GreenTrust header after E1. Make sure the screenshots show no UPN, IP address or location.

**Stage 1 passes only when E1–E4 all match.** If any row differs, stop at this checkpoint and send the redacted evidence. Don't go on to stage 2.

## 9. Stage 2: turn off password-only sign-in to GreenTrust ⏸ PAUSE, only after stage 1 passes

Edit `GTCC-Pilot-API: require MFA`. Set **Users → Include → All users**, keep the emergency-access exclusion, and keep the target resource as `GTCC-Pilot-API` only. Save.

| # | Action | Expected |
|---|---|---|
| E5 | Champion signs in | MFA prompt. After approval, signed in. Log: *Multifactor authentication*, policy **Success**. |
| E6 | Champion denies the prompt | Not signed in. Log: failure. |

After E5 and E6, **no account in this tenant can sign in to GreenTrust with a password alone.** Export and redact E5 and E6 the same way.

- This doesn't switch off passwords tenant-wide. A passwordless rollout across the tenant would be a separate change.
- It doesn't touch the production CyberAbeer site's own sign-in.

## 10. Clean-up when the test ends

1. Switch the policy **Off**, or delete it.
2. Delete `GTCC-Pilot-Web` and `GTCC-Pilot-API`.
3. Remove the trial licences or let the trial lapse. Note whether it lapses on its own or needs cancelling, as shown on the activation screen.
4. To delete the tenant: **Entra ID → Overview → Manage tenants → Delete**. Microsoft requires subscriptions and other resources to be removed first.
5. On the test host, delete `data/entra_test.sqlite3`, `evidence/<date>/raw/` and `pilot/redaction_map.json`.

## 11. Microsoft Learn pages checked (2026-12-03)

| Topic | Page | ms.date |
|---|---|---|
| Create a workforce tenant; only paid customers via Manage tenants; free users via Azure free account | learn.microsoft.com/entra/fundamentals/create-new-tenant | 2026-07-29 |
| P1/P2: only a P2 trial link; no trial length or seat count stated | learn.microsoft.com/entra/fundamentals/get-started-premium | 2025-03-05 |
| Security defaults must be disabled to use Conditional Access; Conditional Access needs P1 | learn.microsoft.com/entra/fundamentals/security-defaults | 2025-07-21 |
| A custom registered app can be targeted; public/native clients can't; Conditional Access applies to the resource | learn.microsoft.com/entra/identity/conditional-access/concept-conditional-access-cloud-apps | 2026-03-24 |
| MFA policy: report-only first, exclude emergency accounts, authentication strength | learn.microsoft.com/entra/identity/conditional-access/policy-all-users-mfa-strength | 2026-03-24 |
| `http` only for localhost; port ignored for localhost; `127.0.0.1` http not addable in the portal | learn.microsoft.com/entra/identity-platform/reply-url | 2025-05-14 |
| Sign-in log tabs: Authentication Details, Conditional Access, Report-only; *Authentication requirement* | learn.microsoft.com/entra/identity/monitoring-health/concept-sign-in-log-activity-details | 2026-03-04 |
| At least two emergency access accounts; exclude them from blocking Conditional Access policies | learn.microsoft.com/entra/identity/role-based-access-control/security-emergency-access | 2026-06-04 |
| Mandatory MFA for the Azure portal and Entra admin center | learn.microsoft.com/entra/identity/authentication/concept-mandatory-multifactor-authentication | 2026-04-03 |

**Not verified here, so check on screen:** the P2 trial's length, seat count and sign-up requirements; the exact report-only result wording; and the error code for a denied MFA prompt.
