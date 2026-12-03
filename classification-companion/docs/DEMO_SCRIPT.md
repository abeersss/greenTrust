# Five-minute customer demo: GreenTrust Classification Companion

**Audience:** prospective customers (security, compliance, data-governance leads).
**Data:** fictional only. **SharePoint Online and Microsoft Purview are simulated** on the presenter's laptop. The app, the policy rules, label mapping, review rules, roles and the hash-chained audit log are the real product code.
**Rehearsed:** 2026-12-03, by a scripted Chromium run of every step below. All outcomes matched this script. Screens are in `docs/demo/`.

---

## Before the meeting (5 minutes, not on screen)

1. In `classification-companion/`, run:
   ```bash
   python tools/demo_rehearsal.py
   ```
   It prints `Open http://127.0.0.1:8765`. Leave that terminal open; you'll type one letter into it in the optional step.
2. Open <http://127.0.0.1:8765> in a browser. Set zoom to 90%. Click the **English** / **العربية** button until the UI is in English.
3. To rehearse again, stop the launcher (`q` then Enter) and start it again. It resets the fictional data. **Don't use the "Reset demo data" button in the app**: it removes the simulated SharePoint library.
4. Keep these reasons ready to paste (or type them):
   - Downgrade: `Board label kept until the Data Owner confirms the board pack was removed.`
   - Protected file: `Protected merger model; treated as Board Restricted until the owner can open it.`
   - Owner: `Keep Board Restricted: file still contains board material.`

**Say once, at the start, and don't oversell later:**
> "Everything you'll see runs on this laptop with fictional files. SharePoint and Purview are simulated here, answering the same way Microsoft's documented Graph API does. The classification engine, review rules and audit log are the real product. I'll finish by telling you exactly what our live pilot in a Microsoft 365 test tenant still has to prove."

---

## Timed script

### 0:00–0:30 · Opening

**Screen:** any tab. The header shows *Local simulation · fictional data · no labels are written to any source* and the badge *Inference: Rules baseline (deterministic, no AI model) · Policy v1*.

> "The problem: you already have Purview sensitivity labels on some files, many unlabeled files, and a written classification policy that nobody can apply by hand at scale. GreenTrust reads the labels you already have, checks file content against **your** approved policy, and routes every disagreement to a named person. It never applies a label by itself."

### 0:30–1:15 · Label-to-policy mapping

**Screen:** **Acting as** → *Layla Admin (fictional) — Administrator*. Tab **Policy Setup**. Scroll to the **Sensitivity label mapping** panel, just below *Approved policy* (`docs/demo/1_mapping.png`).

Point at the rows `…0003 Confidential → Confidential` and `…0004 Board Only → Board Restricted`.

> "Purview labels are identified by GUIDs, and your label names won't match your policy's level names. An administrator maps each label ID to an approved policy level, once. Board Only becomes our Board Restricted level, for example. A label the system has never seen arrives as **Pending**. It is never treated as unlabeled, and every mapping change is audited."

### 1:15–2:15 · Scan a SharePoint library, including a nested folder and a protected file

**Screen:** **Acting as** → *Omar Champion (fictional) — Data Champion*. Tab **Classification Results**. **Collection** → *SharePoint (simulated) · PilotDocs*. Click **Show files in scope**.

> "Omar is a Data Champion. He can scan, but he can't approve anything. First he sees what's in scope before a single file is read for classification."

Point at:
- `nested.docx`, path `/Finance/2026/nested.docx`, with **Confidential** and **Label read**. *"We walk sub-folders, so a file three levels deep is found and its existing label is read."*
- `protected-dke.xlsx`, with **Label could not be extracted** in red. *"This one is protected with Double Key Encryption, so even Purview's own extraction refuses. We say so. We don't pretend it's unlabeled."*
- `unlabeled.docx`, with **No label**. *"Compare that with a genuinely unlabeled file. These are two different statuses, never merged."*

Click **Start scan** (`docs/demo/2_results.png`).

Point at the summary line `… skipped_folders: 1 …`.
> "There's also a folder, HR-restricted, that this connector isn't allowed to open. The scan records it as skipped and audits it. It doesn't silently drop it, and it doesn't ask for more access."

Point at the `unlabeled.docx` row: *Proposed Confidential*, with the Arabic clause §3.2.
> "The proposal cites the exact clause of your approved policy, in English and Arabic. This Arabic employee file matched the national-ID clause."

### 2:15–3:30 · A potential downgrade goes to a human, and the protected file needs a human decision

**Screen:** **Acting as** → *Sara Steward (fictional) — Data Steward*. Tab **Review Queue**. **Flag** → *Would downgrade* (`docs/demo/3_downgrade.png`).

> "Here's the case that worries security teams. The file is labelled **Board Restricted**, but its content only matches our **Confidential** rule. An automated tool might quietly lower the label. We won't."

Click **Confirm** with the reason box empty. A red toast appears: `reason_required_for_flagged_item`.
> "Even the steward can't wave it through. A flagged item needs a written reason."

Paste the downgrade reason, then click **Escalate to Data Owner**.
> "She escalates it to the Data Owner, with her reason on record."

**Flag** → *Label unknown*. Card `protected-dke.xlsx`: **Confirm** is greyed out (`docs/demo/4_protected.png`).
> "For the protected file there's nothing to confirm, because nothing could be read. A person must choose a level explicitly and explain why."

In the drop-down choose **Board Restricted**, paste the protected-file reason, then click **Change to**.

### 3:30–4:00 · The Data Owner decides

**Screen:** **Acting as** → *Noura Owner (fictional) — Data Owner*. **Flag** → *Any*, **Status** → *Escalated*. Card `downgrade-check.docx`.

In the drop-down choose **Board Restricted**, paste the owner reason, then click **Change to**.
> "The owner keeps the higher label. The downgrade didn't happen, and we know who decided and why."

### 4:00–4:40 · The audit trail

**Screen:** **Acting as** → *Ahmed Auditor (fictional) — Auditor*. Tab **Audit Log** (`docs/demo/5_audit.png`).

Point at the green **Hash chain intact** badge, then at these rows, newest first:
- `review_change` by Noura, with her reason and **Board Restricted**;
- `review_change` by Sara on `protected-dke.xlsx`;
- `review_escalate` by Sara, with her reason;
- `scan_completed` by Omar;
- `proposal_created` per file.

> "Every step is in an append-only, hash-chained log: who, which file version, which policy version, what was proposed, what was decided and why. No document content is stored in the log. Auditors get read-only access, and it exports to JSON or CSV."

### 4:40–5:00 · Close: what is simulated and what the pilot proves

> "To be precise about what you've just seen: the SharePoint library and the Purview label answers were simulated on this laptop. Our next step is a pilot in a Microsoft 365 **test** tenant with fictional files, run by your administrator from their own workstation. It proves four things:
> 1. With access granted to **one site or one library only**, the app can list and read those files, and it is **refused** everywhere else.
> 2. Under that same narrow permission, it reads the **real** Purview label IDs, including files in sub-folders, and correctly reports protected files it can't read.
> 3. Changing only a file's label in SharePoint invalidates an earlier review decision.
> 4. Sign-in uses your Microsoft Entra ID, and roles are enforced by the server.
>
> One honest caveat: Microsoft documents label extraction only with a tenant-wide read permission. Reading labels with a site- or library-only permission is exactly what the pilot tests. If it doesn't work, we record that result and pause. We don't quietly ask for broader access."

---

## Optional (if asked, about 40 seconds): changing only the label invalidates an approval

1. As **Sara**, **Status** → *Any*, **Flag** → *Any*. On `labeled.docx` click **Confirm**.
2. In the launcher's terminal type `c` and press Enter. It prints: `label of /labeled.docx changed to 'Internal' (content unchanged)`.
   > "Someone just changed only the label in SharePoint. The text didn't change."
3. Click **Check for changes**, then **Status** → *Stale — fresh review required*. `labeled.docx` is now **Stale**, and its earlier decision is marked `stale`.
4. Tab **Audit Log** (as Ahmed): `decision_marked_stale`, outcome `fresh_review_required`, `existing_label_changed`.
   > "An approval only applies to the exact version and label it was made on."

## Likely questions

| Question | Accurate answer |
|---|---|
| "Does it work with our SharePoint today?" | Not yet verified against any tenant. The connector is built and rehearsed against a simulation of Microsoft's documented API. The test-tenant pilot is the verification step. |
| "Does it write labels to our files?" | No. This version is read-only. "Apply label (simulated)" records the decision only. Writing labels back would be a separate, separately authorized phase. |
| "What permissions does it need?" | The pilot uses only `Sites.Selected` (one site) or `Lists.SelectedOperations.Selected` (one library), with read-only grants. We don't request `Files.Read.All` or any other tenant-wide permission. |
| "Is AI reading our documents?" | This demo uses deterministic rules (shown in the header badge). An optional local model can run on your own hardware. No cloud AI service is called. |
| "Where does data go?" | Nowhere outside the host. The app binds to the local machine, and the audit log stores identifiers and hashes, not content. |

## Don't say

- That labels are read from a real SharePoint or Purview (they're simulated here).
- That the product is "integrated with Purview" or "verified with Microsoft 365". The pilot hasn't run yet.
- That it works with site-only or library-only permissions. That is what the pilot tests, and Microsoft doesn't document it.
