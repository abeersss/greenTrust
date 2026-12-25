# Five-minute customer demo: GreenTrust Classification Companion

**Audience:** prospective customers (security, compliance, data-governance leads).
**What it is:** a **local simulation** on the presenter's Windows PC. All files, people and the policy are **fictional**. SharePoint Online and Microsoft Purview are **simulated**. The policy rules engine, review rules, roles and hash-chained audit log are the real product code.
**Rehearsed:** 2026-12-03 on Windows 11 (Python 3.13.14), clicking through every step below in a browser. Every outcome matched this script, in English and Arabic.

**Live validation is pending**, and must be described that way:
- Microsoft Entra ID sign-in against a real tenant: **pending** (tested only against a simulated identity provider).
- Microsoft 365 / SharePoint file access and Purview label reading in a real tenant: **pending** (see `TENANT_ADMIN_HANDOFF.md`).

---

## Before the meeting (not on screen)

1. Start the demo in PowerShell, from the `classification-companion` folder:
   ```powershell
   python tools\demo_rehearsal.py --reset
   ```
   `--reset` gives fresh fictional data. Use it before each customer meeting. Leave the window open. Without `--reset`, the launcher keeps whatever you did last time.
2. Open <http://127.0.0.1:8765>. Set browser zoom to 90%. If the UI is in Arabic, click **English** (top right).
3. Keep this reason ready to type: `Newsletter is also posted on the public website; Public is correct.`
4. To stop: close the PowerShell window, or type `q` and Enter in it.

**What each person sees** (switch with the **Acting as** menu, top right):

| Acting as (fictional) | Role | Sees and can do |
|---|---|---|
| Layla | Administrator | Policy Setup: the approved policy, its rules with the exact clause in English and Arabic, label mapping, version history. Can edit and approve the policy. |
| Omar | Data Champion | Classification Results: files in scope, then recommendations. Can scan. **Cannot decide**: the server refuses with "Your role does not allow this action." |
| Sara | Data Steward | Review Queue for her collections: Confirm, Change to (reason required), Escalate (reason required), Apply label (simulated). |
| Noura | Data Owner | Escalated items. Resolves them and can apply in simulation. |
| Ahmed | Auditor | Audit Log only (read-only), with the hash-chain status and JSON/CSV export. |

---

## Timed script

### 0:00–0:40 · The customer problem

**Screen:** any tab. Point at the header: *Local simulation · fictional data · no labels are written to any source*.

> "Most organizations already have a written classification policy. The hard part is applying it: different people read the same clause differently, and when someone asks *why is this file Confidential?*, nobody can show the reasoning.
> GreenTrust turns your approved policy into rules, recommends a label for each file with the exact clause behind it, lets a named person make the decision, and keeps the evidence.
> What you'll see is a local simulation on this laptop with fictional files. SharePoint and Purview are simulated. The rules engine, review rules and audit log are the real product."

### 0:40–1:30 · The policy becomes reviewable rules

**Screen:** **Acting as** → *Layla Admin (fictional) — Administrator*. Tab **Policy Setup**. The **Approved policy** panel is at the top, with **Approved rules** open below it.

Point at:
- the line `Version v1 · Northwind Example Co. — Information Classification Policy (FICTIONAL) · Approved by Layla Admin (fictional)`;
- rule **R3.1**: clause *§3.1 (EN)* "Documents containing "salary", "payroll", "IBAN" or "bank account" must be classified as Confidential", the Arabic clause *§3.1 (AR)* under it, and the red **Confidential** level;
- rule **R3.5**: "all staff", "staff newsletter" → **Internal**.

> "This is the customer's own policy, in English and Arabic. Each clause became a rule your administrator reviewed and approved. Nothing is a black box. Every rule shows the exact sentence it came from, in both languages. Changing a rule means a new draft and a new approved version, so you always know which policy a decision was made under."

### 1:30–2:20 · Recommendations, with the reason

**Screen:** **Acting as** → *Omar Champion (fictional) — Data Champion*. Tab **Classification Results**. **Collection** → *Mock SharePoint — Corporate Documents (simulated Microsoft Graph)*.

Click **Show files in scope**. The list shows `Files in scope (nothing has been read for classification yet) — 18`.
> "Omar is a Data Champion. Before anything is read, he sees exactly which files are in scope: 18 fictional files, some in Arabic, some already labelled."

Click **Start scan**. The **Results of scan #1** table appears.

Point at the first row, `payroll_march_2026.docx`: Current label **No label**, Proposed **Confidential**, Reason *Matched indicator phrases of an approved rule: "salary", "payroll", "IBAN"*, *Method: rules*, the clause §3.1 in English and Arabic, and Status **Pending review**.
> "For every file: the recommended label, why it was recommended — the phrases that matched — and the approved clause behind it. The method is plain rules, no AI guesswork. And the status is *Pending review*. GreenTrust never applies a label by itself."

Optional, 10 seconds: tab **Review Queue**, click **Confirm** on any card. Red message: *Your role does not allow this action.*
> "Omar prepared the work, but he can't decide. The server enforces that."

### 2:20–3:30 · The human decision: one approval, one rejection

**Screen:** **Acting as** → *Sara Steward (fictional) — Data Steward*. Tab **Review Queue**.

**Approve.** On the `payroll_march_2026.docx` card, click **▸ Approved clause** to show the clause, then click **Confirm**. The badge becomes **Approved — awaiting application**, and under **Decisions**: *Sara Steward (fictional) · confirm → Confidential*. Click **Apply label (simulated)**. The badge becomes **Applied (simulated)**.
> "Sara is the Data Steward for this library. She agrees, so she confirms. Applying is a separate step. In this simulation it records the decision and writes nothing to the file."

**Reject.** **Level** filter → *Internal*. On the `staff_newsletter_nov_2026.md` card (Proposed **Internal**), choose **Public** in the drop-down and click **Change to** with the reason box empty. Red message: *Write a reason before changing the level or escalating.*
> "She disagrees with this one. The newsletter is also published on the website. But she can't overrule the recommendation silently."

Type the reason, then click **Change to** again. The badge becomes **Approved — awaiting application**, and under **Decisions**: *Sara Steward (fictional) · change → Public · "Newsletter is also posted on the public website; Public is correct."*
> "Her decision wins, and her reason is on record. That's the point: the policy is applied consistently, and every exception is explained."

### 3:30–4:20 · The audit evidence

**Screen:** **Acting as** → *Ahmed Auditor (fictional) — Auditor*. Tab **Audit Log**.

Point at the green **Hash chain intact** badge, then at the newest rows:
- `review_change` · Sara · `staff_newsletter_nov_2026.md` · Proposed **Internal** · Action `change` · Reason *Newsletter is also posted…* · Final label **Public**;
- `label_application_simulated` · Sara · `payroll_march_2026.docx` · **Confidential** · `simulated_success`;
- `review_confirm` · Sara · `payroll_march_2026.docx` · **Confidential**;
- `scan_completed` · Omar, and one `proposal_created` per file.

> "When an auditor asks why a file is Confidential, or why someone overrode the recommendation, the answer is here: who decided, on which version of the file, under which policy version, what was recommended, what was decided and why. The log is append-only and hash-chained, so a tampered entry shows. It stores identifiers and hashes, not document content. Export it as JSON or CSV."

Optional: click **العربية** to show the same screen in Arabic, right to left. Click **English** to switch back.

### 4:20–5:00 · Close: what is simulated and what comes next

> "To be precise: everything you saw ran on this laptop with fictional files, and SharePoint and Purview were simulated. Two things are still pending live validation:
> 1. **Microsoft Entra ID sign-in** with your tenant, with roles enforced by the server.
> 2. **Microsoft 365 and Purview**: reading files and existing sensitivity labels from one approved SharePoint library, with read-only access, in a test tenant with fictional files.
>
> That pilot is run by your administrator from their own workstation. If a step doesn't work with narrow permissions, we record it and pause. We don't quietly ask for broader access."

---

## Optional extensions (if asked, about 1 minute each)

**Existing Purview labels and protected files** (simulated SharePoint). As Omar, **Collection** → *SharePoint (simulated) · PilotDocs*, **Show files in scope**, then **Start scan**. Point at:
- `/Finance/2026/nested.docx` with **Label read**: sub-folders are walked;
- `protected-dke.xlsx` with **Label could not be extracted**: this is never treated as "unlabeled";
- the summary `skipped_folders: 1`: a folder the connector may not open is recorded and audited, not silently dropped.

As Sara, **Flag** → *Would downgrade*: `downgrade-check.docx` is labelled Board Restricted but its content matches Confidential. **Confirm** without a reason is refused with *This item is flagged. Write a reason before confirming it.*

**Changing only the label invalidates an approval.** As Sara, confirm `labeled.docx`. In the launcher window type `c` and Enter. It prints `label of /labeled.docx changed to 'Internal' (content unchanged)`. Click **Check for changes**, then **Status** → *Stale — fresh review required*. In the Audit Log: `decision_marked_stale`. This change lives only in the simulated SharePoint, so it is undone when the launcher stops.

**Escalation.** As Sara, escalate `meeting_notes_misc.txt` (flag *Ambiguous*) with a reason. As Noura (Data Owner), **Status** → *Escalated*, choose a level, give a reason and click **Change to**.

## Likely questions

| Question | Accurate answer |
|---|---|
| "Does it work with our SharePoint today?" | Not yet verified against any tenant. The connector is built and rehearsed against a simulation of Microsoft's documented Graph API. The test-tenant pilot is the verification step. |
| "Does it write labels to our files?" | No. This version is read-only. "Apply label (simulated)" records the decision only. Writing labels back would be a separate, separately authorized phase. |
| "What permissions does it need?" | The pilot uses only `Sites.Selected` (one site) or `Lists.SelectedOperations.Selected` (one library), read-only. No `Files.Read.All` or other tenant-wide permission. |
| "Is AI reading our documents?" | This demo uses deterministic rules (shown in the header badge). An optional local model can run on your own hardware. No cloud AI service is called. |
| "Can people sign in with their Microsoft accounts?" | Entra ID sign-in is built, but tested only against a simulated identity provider. Live validation is pending. |

## Don't say

- That labels are read from a real SharePoint or Purview. They're simulated here.
- That the product is "integrated with Purview", "verified with Microsoft 365" or "works with Entra ID". Those validations are pending.
- That it works with site-only or library-only permissions. That is what the pilot tests, and Microsoft doesn't document it.

## Resetting

- Normal launch (`python tools\demo_rehearsal.py`) keeps the reviews and the audit log from last time.
- `python tools\demo_rehearsal.py --reset` deletes the demo database (`data\demo_rehearsal.sqlite3`) and starts over with fresh fictional data. It never modifies the sample files.
- The in-app **Reset demo data** button (Demo Walkthrough) resets to an unapproved policy. The next normal launch adds the simulated SharePoint library back. Prefer `--reset` before a meeting.
