# Customer request: read-only test in a non-production Microsoft 365 tenant

Send this to the customer contact and ask them to forward it to their IT administrator. Attach `docs/TENANT_ADMIN_HANDOFF.md`, or link to it, and a zip of `sample_data/documents/`. Fill in the bracketed parts.

---

**Subject:** Request: one-hour read-only test of GreenTrust in a non-production Microsoft 365 tenant

Hello [name],

Thank you for your interest in the GreenTrust Classification Companion. Before we ask you to rely on it, we'd like to prove one thing in your environment rather than ours: that it can read your existing Microsoft Purview sensitivity labels in SharePoint Online while being allowed into **one site or one library only**, and is refused everywhere else.

Could your IT administrator run a short read-only test in a **non-production** Microsoft 365 tenant, using fictional files we provide? The step-by-step guide is attached (`TENANT_ADMIN_HANDOFF.md`). It takes about an hour, plus up to an hour for a tenant setting to take effect.

**What the administrator would need to provide**
- A non-production tenant with SharePoint Online and Purview sensitivity labels, such as a test or trial tenant licensed for E3/E5 or Business Premium.
- Someone who can approve app consent (Privileged Role Administrator or Global Administrator) and someone with SharePoint administrator rights. This can be the same person.
- In that tenant:
  - turn on sensitivity labels for SharePoint files;
  - create two test labels;
  - create two small test sites and upload our fictional files.
- Two app registrations. Each has exactly one read-only, scoped permission: `Sites.Selected` (one site) or `Lists.SelectedOperations.Selected` (one library). Each gets a read grant on that site or library only.
- A workstation with Python 3.10+ to run two test commands, then send us the **redacted** results. A tool we supply removes tenant, site and user identifiers before anything leaves the machine.
- Clean-up afterwards: remove the grants and the apps. The guide lists the steps.

**What we will never ask for**
- `Files.Read.All` or any other tenant-wide permission;
- access to production, real documents or customer data;
- passwords, certificates or keys (these stay on your administrator's workstation);
- permission to write or change labels (the test is read-only).

**What you get back:** a short report stating, for each permission type, whether the app read files inside the approved scope, whether it was refused outside it, and whether it read the expected sensitivity label. Microsoft's documentation does not yet describe label reading under these narrow permissions, so the result is genuinely open. If file access works but label reading doesn't, we'll report that as it is and stop. We won't ask for broader access.

Would your team be open to this? If so, please tell us who the administrator will be and a convenient week. We're happy to join a call while they run it.

Kind regards,
[your name]
[title], CyberAbeer
[contact details]
