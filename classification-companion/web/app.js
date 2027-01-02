/* GreenTrust Classification Companion — vanilla JS UI (no external libraries, works offline). */
(function () {
  "use strict";
  const S = { lang: "en", user: "u-admin", tab: "walkthrough", people: [], system: null, policy: null, collections: [],
              collection: "mock-sp", preview: null, results: null, filters: {}, auditFilter: "" };
  try { S.lang = localStorage.getItem("gtcc.lang") || "en"; S.user = localStorage.getItem("gtcc.user") || "u-admin";
        S.tab = localStorage.getItem("gtcc.tab") || "walkthrough"; } catch (e) { /* storage unavailable */ }

  const $ = (sel) => document.querySelector(sel);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const t = (k) => (I18N[S.lang] && I18N[S.lang][k]) || I18N.en[k] || k;

  async function api(method, path, body, asUser) {
    const headers = { "Content-Type": "application/json" };
    if (S.authMode === "entra") {
      const tok = GTCCAuth.token();
      if (!tok) { signInScreen("session_expired"); throw new Error("session_expired"); }
      headers.Authorization = "Bearer " + tok;  // identity and role come only from the validated token
    } else {
      headers["X-Demo-User"] = asUser || S.user;
    }
    const r = await fetch("/api/" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || r.status);
    return data;
  }
  function signInScreen(err) {
    document.body.classList.add("signed-out");
    const msg = err ? `<div class="explain bad" id="signInError">${esc(t("auth_err_" + err) !== "auth_err_" + err ? t("auth_err_" + err) : err)}</div>` : "";
    $("#main").innerHTML = `<section class="panel signin"><h2>${t("sign_in_title")}</h2><p>${t("sign_in_help")}</p>${msg}
      <div class="row"><button class="btn" data-action="sign-in">${t("sign_in")}</button>
      ${err ? `<button class="btn ghost" data-action="sign-out">${t("sign_out")}</button>` : ""}</div></section>`;
  }
  function toast(msg, err) {
    const d = document.createElement("div");
    d.className = "msg" + (err ? " err" : "");
    d.textContent = msg;
    $("#toast").appendChild(d);
    setTimeout(() => d.remove(), err ? 7000 : 3500);
  }
  // Server error codes -> a sentence in the current language; the code stays visible for support and the audit trail.
  function errText(code) {
    const c = String(code || "");
    const k = /^role_.+_lacks_/.test(c) ? "err_role_lacks" : "err_" + c;
    const msg = t(k);
    return msg !== k ? `${msg} (${c})` : c;
  }
  async function act(fn, okMsg) {
    try { const r = await fn(); if (okMsg) toast(okMsg); await render(); return r; }
    catch (e) { toast(t("error") + ": " + errText(e.message), true); }  // no re-render: keep the reviewer's level and reason
  }

  // ---------- helpers
  const levels = () => ((S.policy && (S.policy.approved || S.policy.draft)) || {}).levels || [];
  function levelName(id) {
    if (!id) return "—";
    const lv = levels().find((l) => l.id === id);
    return lv ? (S.lang === "ar" ? lv.name_ar || lv.name_en : lv.name_en || lv.name_ar) : id;
  }
  function levelChip(id) {
    if (!id) return '<span class="muted">—</span>';
    const lv = levels().find((l) => l.id === id);
    return `<span class="level" style="background:${esc((lv && lv.color) || "#555")}">${esc(levelName(id))}</span>`;
  }
  const personName = (id) => { const p = S.people.find((x) => x.id === id); return p ? (S.lang === "ar" ? p.display_name_ar : p.display_name) : id || "system"; };
  const me = () => S.people.find((p) => p.id === S.user) || {};
  const flagChips = (flags) => (flags || []).map((f) => `<span class="badge ${["unreadable", "would_downgrade", "access_denied", "label_unavailable"].includes(f) ? "bad" : "flag"}">${esc(t("f_" + f))}</span>`).join("");
  const labelStatusChip = (av) => av && av.label_status ? `<span class="badge ${["labeled", "unlabeled"].includes(av.label_status) ? "" : av.label_status === "unsupported" ? "" : "bad"}" title="${esc(av.label_guid || "")}">${esc(t("ls_" + av.label_status))}</span>` : "";
  const pathLine = (a) => a.path && a.path !== "/" + a.name && a.path !== a.name ? `<div class="muted small mono">${esc(a.path)}</div>` : "";
  const statusChip = (s) => `<span class="badge ${s === "applied" ? "ok" : s === "stale" ? "bad" : s === "escalated" ? "flag" : ""}">${esc(t("st_" + s))}</span>`;
  function clauseHtml(sources) {
    return (sources || []).map((s) => `<div class="clause" dir="${s.lang === "ar" ? "rtl" : "ltr"}" lang="${esc(s.lang)}"><span class="badge src">${esc(s.clause_ref)}</span> ${esc(s.text)}</div>`).join("");
  }
  function reasonText(p) {
    let txt = t("rc_" + (p.reason_code || "rule_match"));
    const ind = (p.matched || []).filter((m) => p.rule_ids.includes(m.rule_id)).flatMap((m) => m.indicators);
    if (ind.length) txt += ": " + ind.map((x) => `“${x}”`).join(", ");
    if (p.unreadable_code) txt += ` (${p.unreadable_code})`;
    return txt;
  }
  function levelOptions(selected, includeBlank) {
    return (includeBlank ? `<option value="">${esc(t("choose"))}</option>` : "") +
      levels().slice().sort((a, b) => a.rank - b.rank).map((l) => `<option value="${esc(l.id)}" ${l.id === selected ? "selected" : ""}>${esc(levelName(l.id))}</option>`).join("");
  }
  function download(name, content, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- shell
  function applyLang() {
    document.documentElement.lang = S.lang;
    document.documentElement.dir = S.lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $("#langToggle").textContent = t("lang_toggle");
  }
  function renderShell() {
    applyLang();
    if (S.authMode === "entra") {
      const me = S.me || {};
      $("#who").innerHTML = `<span id="signedInAs">${esc(S.lang === "ar" ? me.display_name_ar : me.display_name)} — ${esc(t("role_" + me.role))}</span>
        <button class="btn ghost" data-action="sign-out">${t("sign_out")}</button>`;
      document.querySelectorAll('[data-tab="walkthrough"]').forEach((b) => { b.hidden = true; });
      $(".foot").textContent = t("footer_entra");
    }
    if ($("#userSelect")) $("#userSelect").innerHTML = S.people.map((p) => `<option value="${esc(p.id)}" ${p.id === S.user ? "selected" : ""}>${esc(S.lang === "ar" ? p.display_name_ar : p.display_name)} — ${esc(t("role_" + p.role))}${p.active ? "" : " (inactive)"}</option>`).join("");
    const sys = S.system;
    $("#modeBadge").textContent = sys ? `${t("engine")}: ${sys.engine.label}${sys.policy_version ? " · " + t("policy_v") + " v" + sys.policy_version : ""}` : "";
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === S.tab));
  }

  async function load() {
    [S.people, S.system, S.policy, S.collections] = await Promise.all([api("GET", "people"), api("GET", "system"), api("GET", "policy"), api("GET", "collections")]);
  }

  async function render() {
    await load();
    renderShell();
    const view = { policy: viewPolicy, results: viewResults, queue: viewQueue, audit: viewAudit, walkthrough: viewWalkthrough }[S.tab];
    $("#main").innerHTML = await view();
  }

  // ---------- Policy Setup
  async function viewPolicy() {
    const { approved, draft, history } = S.policy;
    let h = `<section class="panel"><h2>${t("approved_policy")}</h2>`;
    h += approved ? `<p>${t("version")} <b>v${approved.version_no}</b> · ${esc(approved.title)} · ${t("approved_by")} ${esc(personName(approved.approved_by))} · ${esc(approved.approved_at)}<br>
        <span class="muted small">rules hash <code>${esc(approved.rules_hash.slice(0, 16))}</code> · ${approved.rules.filter((r) => r.enabled).length} ${t("approved_rules")}</span></p>
        <details open><summary>${t("approved_rules")}</summary><p class="muted small">${t("approved_rules_help")}</p><div class="table-wrap"><table>
        <thead><tr><th>ID</th><th>${t("source_clause")}</th><th>${t("level")}</th><th>${t("indicators")}</th><th>${t("enabled")}</th></tr></thead><tbody>
        ${approved.rules.map((r) => `<tr><td><b>${esc(r.id)}</b>${r.rule_type === "default" ? ' <span class="badge">default</span>' : ""}</td><td style="min-width:280px">${clauseHtml(r.sources)}</td>
          <td>${levelChip(r.level_id)}</td><td class="small">${esc((r.keywords || []).join(", "))}${(r.patterns || []).length ? `<br><code>${esc(r.patterns.join(" ;; "))}</code>` : ""}</td>
          <td>${r.enabled ? "✓" : "—"}</td></tr>`).join("")}</tbody></table></div></details>`
      : `<p class="muted">${t("none_yet")}</p>`;
    if (approved && !draft) h += `<button class="btn ghost" data-action="draft-from-current">${t("new_draft_from_current")}</button>`;
    h += `</section>`;

    const maps = await api("GET", "label-mappings");
    const lvls = (approved || draft || { levels: [] }).levels;
    h += `<section class="panel"><h2>${t("label_mapping")}</h2><p class="muted small">${t("label_mapping_help")}</p><div class="table-wrap"><table>
      <thead><tr><th>${t("label_id")}</th><th>${t("name_en")}</th><th>${t("status")}</th><th>${t("level")}</th><th>${t("source")}</th><th></th></tr></thead><tbody>
      ${maps.map((m) => `<tr data-guid="${esc(m.label_guid)}"><td><code>${esc(m.label_guid)}</code></td><td>${esc(m.display_name || "—")}</td>
        <td><span class="badge ${m.status === "mapped" ? "ok" : m.status === "pending" ? "flag" : "bad"}">${esc(t("lm_" + m.status))}</span></td>
        <td><select data-f="level"><option value="">—</option>${lvls.map((l) => `<option value="${esc(l.id)}" ${m.level_id === l.id ? "selected" : ""}>${esc(levelName(l.id))}</option>`).join("")}</select></td>
        <td class="small">${esc(m.source || "")}${m.updated_by ? " · " + esc(personName(m.updated_by)) : ""}</td>
        <td><input data-f="note" placeholder="${esc(t("note"))}" size="18"> <button class="btn ghost" data-action="map-label">${t("save")}</button>
        <button class="btn ghost" data-action="reject-label">${t("reject")}</button></td></tr>`).join("")}</tbody></table></div></section>`;

    const d = draft || { title: "", sources: [], levels: approved ? approved.levels : [] };
    const src = (lang) => ((d.sources || []).find((s) => s.lang === lang) || {}).text || "";
    h += `<section class="panel"><h2>${t("draft_policy")}</h2>
      <p class="muted small">${t("policy_text_help")}</p>
      <div class="row"><label>${t("title")} <input id="pTitle" size="60" value="${esc(d.title)}"></label>
      <button class="btn ghost" data-action="load-sample">${t("load_sample")}</button></div>
      <div class="grid2" style="margin-top:10px">
        <label>${t("english")}<textarea id="pEn" dir="ltr" lang="en">${esc(src("en"))}</textarea></label>
        <label>${t("arabic")}<textarea id="pAr" dir="rtl" lang="ar">${esc(src("ar"))}</textarea></label>
      </div>
      <h3>${t("levels")}</h3><p class="muted small">${t("levels_help")}</p>
      <div class="table-wrap"><table id="levelsTable"><thead><tr><th>${t("id")}</th><th>${t("name_en")}</th><th>${t("name_ar")}</th><th>${t("rank")}</th><th>${t("custom")}</th><th></th></tr></thead><tbody>
      ${(d.levels || []).map(levelRow).join("")}</tbody></table></div>
      <div class="row" style="margin-top:8px"><button class="btn ghost" data-action="add-level">${t("add_level")}</button>
      ${draft ? `<button class="btn ghost" data-action="save-levels">${t("save_levels")}</button>` : ""}
      <button class="btn" data-action="extract">${t("extract_rules")}</button></div></section>`;

    if (draft) {
      h += `<section class="panel"><h2>${t("flags")}</h2>`;
      h += draft.flags.length ? draft.flags.map(flagCard).join("") : `<p class="muted">${t("no_flags")}</p>`;
      h += `</section><section class="panel"><h2>${t("rules")}</h2><p class="muted small">${t("rules_help")}</p><div class="table-wrap"><table>
        <thead><tr><th>ID</th><th>${t("source_clause")}</th><th>${t("level")}</th><th>${t("indicators")}</th><th>${t("patterns")}</th><th>${t("enabled")}</th><th></th></tr></thead><tbody>
        ${draft.rules.map(ruleRow).join("")}</tbody></table></div></section>`;
      const blockers = S.policy.draft_blockers || [];
      h += `<section class="panel"><h2>${t("approve_policy")}</h2>
        ${blockers.length ? `<div class="explain bad">${t("blockers")}: ${blockers.map((b) => esc(b.flag || b.rule || b.code)).join(", ")}</div>` : ""}
        <div class="row"><input id="approveNote" placeholder="${esc(t("approval_note"))}" size="50">
        <button class="btn" data-action="approve" ${blockers.length ? "disabled" : ""}>${t("approve_policy")}</button></div></section>`;
    }
    h += `<section class="panel"><h2>${t("history")}</h2><table><thead><tr><th>${t("version")}</th><th>${t("status")}</th><th>${t("approved_by")}</th><th>${t("at")}</th><th>hash</th></tr></thead><tbody>
      ${history.map((v) => `<tr><td>${v.version_no ? "v" + v.version_no : "—"}</td><td>${esc(v.status)}</td><td>${esc(personName(v.approved_by))}</td><td>${esc(v.approved_at || v.created_at)}</td><td><code>${esc((v.rules_hash || "").slice(0, 12))}</code></td></tr>`).join("")}</tbody></table></section>`;
    return h;
  }
  const levelRow = (l) => `<tr data-level><td><input data-f="id" value="${esc(l.id)}" size="14"></td><td><input data-f="name_en" value="${esc(l.name_en)}"></td>
    <td><input data-f="name_ar" value="${esc(l.name_ar)}" dir="rtl"></td><td><input data-f="rank" type="number" value="${esc(l.rank)}" style="width:5em"></td>
    <td><input data-f="custom" type="checkbox" ${l.custom ? "checked" : ""}><input data-f="color" type="hidden" value="${esc(l.color || "#555555")}"></td>
    <td><button class="btn ghost" data-action="remove-level">✕</button></td></tr>`;
  function ruleRow(r) {
    return `<tr data-rule="${esc(r.id)}"><td><b>${esc(r.id)}</b><br><span class="badge">${esc(r.extracted_by)}</span>${r.edited ? '<span class="badge ok">edited</span>' : ""}${r.rule_type === "default" ? '<span class="badge">default</span>' : ""}</td>
      <td style="min-width:280px">${clauseHtml(r.sources)}</td>
      <td><select data-f="level_id">${levelOptions(r.level_id, true)}</select></td>
      <td><input class="kw-input" data-f="keywords" value="${esc(r.keywords.join(", "))}" ${r.rule_type === "default" ? "disabled" : ""}></td>
      <td><input data-f="patterns" value="${esc((r.patterns || []).join(" ;; "))}" placeholder="regex ;; regex" size="12"></td>
      <td><input type="checkbox" data-f="enabled" ${r.enabled ? "checked" : ""}></td>
      <td><button class="btn ghost" data-action="save-rule">${t("save")}</button></td></tr>`;
  }
  function flagCard(f) {
    const rules = (S.policy.draft.rules || []).filter((r) => f.rule_ids.includes(r.id));
    let explain = f.kind === "unclear" ? (f.issues || []).map((i) => t("issue_" + i)).join("; ") + (f.vague_terms && f.vague_terms.length ? " — “" + f.vague_terms.join("”, “") + "”" : "")
      : t("subkind_" + f.subkind) + (f.overlaps ? ": " + f.overlaps.map((o) => `“${o[0]}” ↔ “${o[1]}”`).join(", ") : "") + (f.levels ? " (" + f.levels.map(levelName).join(" ≠ ") + ")" : "");
    const opts = f.kind === "unclear" ? ["dismiss_not_a_rule", "accept_as_is"] : ["route_to_review", "prefer_higher", ...f.rule_ids.map((r) => "prefer_rule:" + r)];
    const res = f.resolution;
    return `<div class="card flagged" data-flag="${esc(f.id)}"><div class="head"><span class="name">${t(f.kind === "unclear" ? "flag_unclear" : "flag_conflict")} · ${esc(f.rule_ids.join(" / "))}</span>
      ${res ? `<span class="badge ok">${t("resolved")}: ${esc(res.action)}</span>` : ""}</div>
      <div class="explain">${esc(explain)}</div>${rules.map((r) => clauseHtml(r.sources)).join("")}
      <div class="actions"><select data-f="action"><option value="">${t("choose")}</option>${opts.map((o) => `<option value="${esc(o)}" ${res && res.action === o ? "selected" : ""}>${esc(o.startsWith("prefer_rule:") ? t("res_prefer_rule") + " " + o.split(":")[1] : t("res_" + o))}</option>`).join("")}</select>
      <input type="text" data-f="note" placeholder="${esc(t("note"))}" value="${esc(res ? res.note : "")}"><button class="btn" data-action="resolve-flag">${t("resolve")}</button></div></div>`;
  }
  function readLevels() {
    return [...document.querySelectorAll("#levelsTable tr[data-level]")].map((tr) => {
      const g = (f) => tr.querySelector(`[data-f="${f}"]`);
      return { id: g("id").value.trim(), name_en: g("name_en").value.trim(), name_ar: g("name_ar").value.trim(), rank: Number(g("rank").value),
        custom: g("custom").checked, color: g("color").value, aliases: [] };
    });
  }

  // ---------- Classification Results
  async function viewResults() {
    if (!S.policy.approved) return `<section class="panel"><p class="explain">${t("need_policy")}</p></section>`;
    let h = `<section class="panel"><div class="row"><label>${t("collection")} <select id="collSel">${S.collections.map((c) => `<option value="${esc(c.id)}" ${c.id === S.collection ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
      <button class="btn ghost" data-action="preview">${t("preview_scope")}</button>
      <button class="btn" data-action="scan" ${S.preview && S.preview.collection.id === S.collection ? "" : "disabled"}>${t("start_scan")}</button>
      <span class="muted small">${t("scan_note")}</span></div>`;
    if (S.preview && S.preview.collection.id === S.collection) {
      h += `<h3>${t("in_scope")} — ${S.preview.items.length}</h3><div class="table-wrap"><table><thead><tr><th>${t("file")}</th><th>${t("path")}</th><th>${t("size")}</th><th>${t("current_label")}</th><th>${t("format")}</th></tr></thead><tbody>
        ${S.preview.items.map((i) => `<tr><td>${esc(i.name)}</td><td class="mono">${esc(i.path)}</td><td>${i.size} B</td><td>${levelChip(i.existing_label)} ${labelStatusChip(i)}</td><td>${i.supported_format ? `<span class="badge ok">${t("supported")}</span>` : `<span class="badge bad">${t("unsupported")}</span>`}</td></tr>`).join("")}
        </tbody></table></div>`;
    }
    h += `</section>`;
    const res = await api("GET", "results?collection=" + encodeURIComponent(S.collection));
    if (!res.scan_run) return h + `<section class="panel"><p class="muted">${t("no_results")}</p></section>`;
    const run = res.scan_run;
    h += `<section class="panel"><h2>${t("results_for")} #${run.id}</h2><p class="muted small">${esc(run.engine)} · ${t("policy_v")} ${esc(res.proposals[0] ? "v" + res.proposals[0].policy_version_no : "")} · ${esc(run.finished_at)} · ${Object.entries(run.summary).map(([k, v]) => esc(k) + ": " + v).join(" · ")}</p>
      <div class="table-wrap"><table><thead><tr><th>${t("file")}</th><th>${t("current_label")}</th><th>${t("proposed")}</th><th>${t("reason")}</th><th>${t("clause")}</th><th>${t("status")}</th></tr></thead><tbody>
      ${res.proposals.map((p) => `<tr><td><b>${esc(p.asset.name)}</b>${pathLine(p.asset)}<span class="badge">${esc(p.asset.language || "?")}</span><span class="muted small mono">${esc(p.asset_version.content_hash)}</span></td>
        <td>${levelChip(p.asset_version.existing_label)}<br>${labelStatusChip(p.asset_version)}</td><td>${levelChip(p.proposed_level)}<br>${flagChips(p.flags)}</td>
        <td class="small">${esc(reasonText(p))}<br><span class="muted">${t("method")}: ${esc(p.method)}</span></td>
        <td style="min-width:260px">${p.clauses.map((c) => clauseHtml(c.sources)).join("") || '<span class="muted">—</span>'}</td><td>${statusChip(p.status)}</td></tr>`).join("")}
      </tbody></table></div></section>`;
    return h;
  }

  // ---------- Review Queue
  async function viewQueue() {
    const f = S.filters;
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    const items = await api("GET", "queue?" + qs);
    const sims = await api("GET", "simulated-labels");
    let h = `<section class="panel"><h2>${t("filters")}</h2><div class="row">
      <label>${t("level")} <select data-filter="level"><option value="">${t("all_levels")}</option>${levelOptions(f.level)}</select></label>
      <label>${t("status")} <select data-filter="status"><option value="">${t("any")}</option>${["pending", "escalated", "approved", "applied", "stale"].map((s) => `<option value="${s}" ${f.status === s ? "selected" : ""}>${esc(t("st_" + s))}</option>`).join("")}</select></label>
      <label>Flag <select data-filter="flag"><option value="">${t("any")}</option>${["ambiguous", "conflict", "unreadable", "existing_label_conflict", "would_downgrade", "label_unmapped", "label_unavailable", "access_denied"].map((s) => `<option value="${s}" ${f.flag === s ? "selected" : ""}>${esc(t("f_" + s))}</option>`).join("")}</select></label>
      <label><input type="checkbox" data-filter="label_conflict" ${f.label_conflict ? "checked" : ""}> ${t("only_conflicts")}</label>
      <button class="btn ghost" data-action="check-changes">${t("check_changes")}</button></div>
      <p class="muted small">${esc(t("acting_as"))}: <b>${esc(personName(S.user))}</b> (${esc(t("role_" + (me().role || "")))})</p></section>`;
    if (!items.length) h += `<p class="muted">${t("queue_empty")}</p>`;
    h += items.map((p) => queueCard(p, sims)).join("");
    return h;
  }
  function queueCard(p, sims) {
    const flagged = p.flags.length > 0;
    const sim = sims.find((s) => s.asset_id === p.asset.id);
    const canDecide = p.status === "pending" || p.status === "escalated";
    const explains = p.flags.filter((f) => I18N.en["x_" + f]).map((f) => `<div class="explain ${["unreadable", "would_downgrade", "access_denied", "label_unavailable"].includes(f) ? "bad" : ""}">${esc(t("x_" + f))}</div>`).join("");
    const conflictClauses = (p.conflict_clauses || []).map((c) => `<div><span class="muted small">${esc(c.rule_id)} → ${esc(levelName(c.level_id))}</span>${clauseHtml(c.sources)}</div>`).join("");
    const decisions = p.decisions.map((d) => `<li>${esc(d.created_at)} · <b>${esc(personName(d.reviewer_id))}</b> · ${esc(d.action)} ${d.final_level ? "→ " + esc(levelName(d.final_level)) : ""} ${d.reason ? "· “" + esc(d.reason) + "”" : ""} <span class="badge ${d.state === "stale" ? "bad" : ""}">${esc(d.state)}</span></li>`).join("");
    const apps = p.applications.map((a) => `<li>${esc(a.created_at)} · ${esc(personName(a.actor_id))} · <span class="badge ${a.outcome === "blocked" ? "bad" : "ok"}">${esc(a.outcome)}</span> ${esc(a.block_reason || levelName(a.level_id))}</li>`).join("");
    return `<div class="card ${p.status === "stale" ? "stale" : flagged ? "flagged" : ""}" data-proposal="${p.id}">
      <div class="head"><span class="name">${esc(p.asset.name)} <span class="badge">${esc(p.asset.language || "?")}</span></span><span>${statusChip(p.status)} ${flagChips(p.flags)}</span></div>
      ${pathLine(p.asset)}
      <dl class="kv"><dt>${t("current_label")}</dt><dd>${levelChip(p.asset_version.existing_label)} ${labelStatusChip(p.asset_version)}</dd>
        <dt>${t("proposed")}</dt><dd>${levelChip(p.proposed_level)}</dd>
        <dt>${t("reason")}</dt><dd>${esc(reasonText(p))}</dd>
        <dt>${t("file_version")}</dt><dd class="mono">${esc(p.asset_version.version)} · ${esc(p.asset_version.content_hash)} · ${t("policy_v")} v${esc(p.policy_version_no)}</dd>
        ${sim ? `<dt>${t("simulated_label")}</dt><dd>${levelChip(sim.level_id)} <span class="muted small">${esc(sim.applied_at)}</span></dd>` : ""}</dl>
      ${explains}
      <details ${flagged ? "open" : ""}><summary>${t("clause")}</summary>${p.clauses.map((c) => clauseHtml(c.sources)).join("")}${conflictClauses}</details>
      ${decisions ? `<h3 class="small">${t("decisions")}</h3><ul class="small">${decisions}</ul>` : ""}
      ${apps ? `<h3 class="small">${t("applications")}</h3><ul class="small">${apps}</ul>` : ""}
      <div class="actions">
        ${canDecide ? `<input type="text" data-f="reason" placeholder="${esc(t("reason_placeholder"))}">
          <button class="btn" data-action="decide" data-kind="confirm" ${p.proposed_level ? "" : "disabled"}>${t("confirm")}</button>
          <select data-f="final_level">${levelOptions(null, true)}</select><button class="btn warn" data-action="decide" data-kind="change">${t("change_to")}</button>
          ${p.status === "pending" ? `<button class="btn ghost" data-action="decide" data-kind="escalate">${t("escalate")}</button>` : ""}` : ""}
        ${p.status !== "applied" && p.status !== "superseded" ? `<button class="btn ${p.status === "approved" ? "" : "ghost"}" data-action="apply">${t("apply")}</button>` : ""}
        ${p.asset.collection_id === "mock-sp" && p.asset.name === "customer_list.txt" && p.asset_version.version.endsWith(',1"') ? `<button class="btn ghost" data-action="sim-edit" data-ext="${esc(p.asset.external_id)}">${t("simulate_edit")}</button>` : ""}
      </div></div>`;
  }

  // ---------- Audit Log
  async function viewAudit() {
    let data;
    try { data = await api("GET", "audit" + (S.auditFilter ? "?event_type=" + encodeURIComponent(S.auditFilter) : "")); }
    catch (e) { return `<section class="panel"><p class="explain bad">${esc(e.message)}</p></section>`; }
    const types = ["", "policy_version_approved", "scan_completed", "proposal_created", "review_confirm", "review_change", "review_escalate", "label_approved",
      "label_application_simulated", "label_application_blocked", "decision_marked_stale"];
    return `<section class="panel"><h2>${t("tab_audit")}</h2><p class="muted small">${t("audit_help")}</p>
      <div class="row"><select id="auditFilter">${types.map((x) => `<option value="${x}" ${x === S.auditFilter ? "selected" : ""}>${x || t("all_events")}</option>`).join("")}</select>
      <span class="badge ${data.chain.ok ? "ok" : "bad"}">${data.chain.ok ? t("chain_ok") : t("chain_bad")}</span>
      <button class="btn ghost" data-action="export" data-fmt="json">${t("export_json")}</button><button class="btn ghost" data-action="export" data-fmt="csv">${t("export_csv")}</button></div>
      <div class="table-wrap"><table><thead><tr><th>#</th><th>${t("at")}</th><th>${t("event")}</th><th>${t("actor")}</th><th>${t("asset")}</th><th>${t("file_version")}</th><th>${t("policy_v")}</th>
      <th>${t("proposed_label")}</th><th>${t("reviewer_action")}</th><th>${t("reason")}</th><th>${t("final_label")}</th><th>${t("outcome")}</th></tr></thead><tbody>
      ${data.events.map((e) => `<tr><td>${e.id}</td><td class="small">${esc(e.ts)}</td><td><code>${esc(e.event_type)}</code></td><td class="small">${esc(personName(e.actor_id))}<br><span class="muted">${esc(e.actor_role)}</span></td>
        <td class="small">${esc(e.asset_name || "")}<br><span class="mono muted">${esc(e.asset_id || "")}</span></td><td class="mono small">${esc(e.asset_version || "")}<br>${esc(e.content_hash || "")}</td>
        <td>${e.policy_version ? "v" + e.policy_version : ""}</td><td>${e.proposed_label ? levelChip(e.proposed_label) : ""}</td><td>${esc(e.reviewer_action || "")}</td>
        <td class="small">${esc(e.reason || "")}</td><td>${e.final_label ? levelChip(e.final_label) : ""}</td><td class="small">${esc(e.outcome || "")}${e.details && e.details.block_reason ? "<br>" + esc(e.details.block_reason) : ""}${e.details && e.details.reasons ? "<br>" + esc(e.details.reasons.join(", ")) : ""}</td></tr>`).join("")}
      </tbody></table></div></section>`;
  }

  // ---------- Demo Walkthrough
  const WT = [
    { key: "wt1", user: "u-admin", tab: "policy", done: () => !!S.policy.approved },
    { key: "wt2", user: "u-champion", tab: "results" },
    { key: "wt3", user: "u-steward-sara", tab: "queue" },
    { key: "wt4", user: "u-steward-sara", tab: "queue" },
    { key: "wt5", user: "u-steward-sara", tab: "queue" },
    { key: "wt6", user: "u-steward-sara", tab: "queue" },
    { key: "wt7", user: "u-admin", tab: "queue" },
    { key: "wt8", user: "u-steward-sara", tab: "audit" },
  ];
  async function viewWalkthrough() {
    const sys = S.system;
    return `<section class="panel"><h2>${t("tab_walkthrough")}</h2><p>${t("wt_intro")}</p>
      <ol class="steps">${WT.map((s, i) => `<li class="${s.done && s.done() ? "done" : ""}"><div>${esc(t(s.key))}</div><div class="row" style="margin-top:6px">
        <span class="badge">${esc(personName(s.user))}</span>
        <button class="btn ghost" data-action="wt-open" data-i="${i}">${t("go_to_screen")}</button>
        <button class="btn" data-action="wt-do" data-i="${i}">${t("do_it")}</button></div></li>`).join("")}</ol></section>
      <section class="panel"><h2>${t("provenance")}</h2><dl class="kv">${Object.entries(sys.data_provenance).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}
        <dt>mode</dt><dd>${esc(sys.mode)} — ${esc(sys.connectors)}</dd></dl>
        <button class="btn bad" data-action="reset">${t("reset_demo")}</button></section>`;
  }
  async function findProposal(name) {
    const q = await api("GET", "queue");
    return q.find((p) => p.asset.name === name);
  }
  const WT_DO = [
    async () => {
      const d = (await api("GET", "policy")).draft;
      if (!d) throw new Error("no_draft_policy (reset the demo)");
      for (const f of d.flags.filter((x) => !x.resolution)) {
        await api("POST", `policy/draft/flags/${encodeURIComponent(f.id)}/resolve`, f.kind === "unclear"
          ? { action: "dismiss_not_a_rule", note: "Vague clause; not enforceable." } : { action: "route_to_review", note: "Route overlapping matches to a reviewer." }, "u-admin");
      }
      await api("POST", "policy/draft/approve", { note: "Demo walkthrough approval" }, "u-admin");
    },
    async () => { S.preview = await api("GET", "collections/mock-sp/preview"); await api("POST", "scan", { collection_id: "mock-sp" }, "u-champion"); },
    async () => { const p = await findProposal("payroll_march_2026.docx"); await api("POST", `proposals/${p.id}/decide`, { action: "confirm" }, "u-steward-sara"); },
    async () => { const p = await findProposal("staff_newsletter_nov_2026.md"); await api("POST", `proposals/${p.id}/decide`, { action: "change", final_level: "public", reason: "Comms approved this issue for the public careers page." }, "u-steward-sara"); },
    async () => { const p = await findProposal("meeting_notes_misc.txt"); await api("POST", `proposals/${p.id}/decide`, { action: "escalate", reason: "No specific rule matched; owner to decide." }, "u-steward-sara"); },
    async () => { const p = await findProposal("payroll_march_2026.docx"); await api("POST", `proposals/${p.id}/apply`, null, "u-steward-sara"); },
    async () => {
      let p = await findProposal("customer_list.txt");
      if (p.status === "pending") await api("POST", `proposals/${p.id}/decide`, { action: "confirm" }, "u-steward-sara");
      await api("POST", "demo/simulate-edit", { collection_id: "mock-sp", external_id: p.asset.external_id }, "u-admin");
      try { await api("POST", `proposals/${p.id}/apply`, null, "u-steward-sara"); } catch (e) { toast(e.message, true); }
    },
    async () => {
      for (const n of ["meeting_notes_misc.txt", "vendor_contract_draft.txt"]) {
        const p = await findProposal(n);
        try { await api("POST", `proposals/${p.id}/apply`, null, "u-steward-sara"); } catch (e) { toast(n + ": " + e.message, true); }
      }
      S.tab = "audit";
    },
  ];

  // ---------- events
  document.addEventListener("click", async (ev) => {
    const tab = ev.target.closest(".tab");
    if (tab) { S.tab = tab.dataset.tab; try { localStorage.setItem("gtcc.tab", S.tab); } catch (e) {} return render(); }
    const b = ev.target.closest("[data-action]");
    if (!b) return;
    const a = b.dataset.action;
    const card = b.closest("[data-proposal]");
    if (a === "sign-in") return GTCCAuth.login();
    if (a === "sign-out") return GTCCAuth.logout();
    if (a === "load-sample") {
      const s = await api("GET", "policy/sample");
      $("#pEn").value = s.en; $("#pAr").value = s.ar; $("#pTitle").value = "Northwind Example Co. — Information Classification Policy (FICTIONAL)";
      if (!document.querySelector("#levelsTable tr[data-level]")) $("#levelsTable tbody").innerHTML = s.levels.map(levelRow).join("");
    } else if (a === "add-level") {
      $("#levelsTable tbody").insertAdjacentHTML("beforeend", levelRow({ id: "", name_en: "", name_ar: "", rank: 5, custom: true, color: "#00796b" }));
    } else if (a === "remove-level") { b.closest("tr").remove();
    } else if (a === "save-levels") { act(() => api("PUT", "policy/draft/levels", { levels: readLevels() }), t("saved"));
    } else if (a === "extract") {
      const sources = [{ lang: "en", text: $("#pEn").value }, { lang: "ar", text: $("#pAr").value }];
      act(() => api("POST", "policy/draft", { title: $("#pTitle").value, sources, levels: readLevels() }), t("done"));
    } else if (a === "draft-from-current") { act(() => api("POST", "policy/draft/from-current"), t("done"));
    } else if (a === "save-rule") {
      const tr = b.closest("tr"); const g = (f) => tr.querySelector(`[data-f="${f}"]`);
      act(() => api("PUT", "policy/draft/rules/" + encodeURIComponent(tr.dataset.rule), {
        level_id: g("level_id").value || null, keywords: g("keywords").value.split(/[,،]/), enabled: g("enabled").checked,
        patterns: g("patterns").value ? g("patterns").value.split(";;").map((x) => x.trim()) : [] }), t("saved"));
    } else if (a === "resolve-flag") {
      const c = b.closest("[data-flag]");
      act(() => api("POST", `policy/draft/flags/${encodeURIComponent(c.dataset.flag)}/resolve`, { action: c.querySelector('[data-f="action"]').value, note: c.querySelector('[data-f="note"]').value }), t("resolved"));
    } else if (a === "map-label" || a === "reject-label") {
      const tr = b.closest("tr");
      const level = a === "map-label" ? tr.querySelector('[data-f="level"]').value || null : null;
      act(() => api("POST", "label-mappings/" + encodeURIComponent(tr.dataset.guid), { level_id: level, note: tr.querySelector('[data-f="note"]').value }), t("saved"));
    } else if (a === "approve") { act(() => api("POST", "policy/draft/approve", { note: $("#approveNote").value }), t("done"));
    } else if (a === "preview") { S.collection = $("#collSel").value; act(async () => { S.preview = await api("GET", `collections/${S.collection}/preview`); });
    } else if (a === "scan") { act(() => api("POST", "scan", { collection_id: S.collection }), t("done"));
    } else if (a === "decide") {
      const body = { action: b.dataset.kind, reason: card.querySelector('[data-f="reason"]').value };
      if (b.dataset.kind === "change") body.final_level = card.querySelector('[data-f="final_level"]').value;
      act(() => api("POST", `proposals/${card.dataset.proposal}/decide`, body), t("saved"));
    } else if (a === "apply") { act(() => api("POST", `proposals/${card.dataset.proposal}/apply`), t("done"));
    } else if (a === "sim-edit") { act(() => api("POST", "demo/simulate-edit", { collection_id: "mock-sp", external_id: b.dataset.ext }), t("done"));
    } else if (a === "check-changes") { act(() => api("POST", "check-changes"), t("done"));
    } else if (a === "export") {
      try {
        const r = await api("GET", "audit/export?format=" + b.dataset.fmt);
        if (r.format === "csv") download("gtcc-audit.csv", r.content, "text/csv");
        else download("gtcc-audit.json", JSON.stringify(r, null, 2), "application/json");
      } catch (e) { toast(e.message, true); }
    } else if (a === "reset") { if (confirm(t("reset_demo") + "?")) { S.preview = null; act(() => api("POST", "demo/reset", null, "u-admin"), t("done")); }
    } else if (a === "wt-open" || a === "wt-do") {
      const step = WT[Number(b.dataset.i)];
      S.user = step.user; try { localStorage.setItem("gtcc.user", S.user); } catch (e) {}
      if (a === "wt-do") { toast(t("working")); await act(WT_DO[Number(b.dataset.i)], t("done")); if (S.tab !== "audit") return; }
      else { S.tab = step.tab; }
      render();
    }
  });
  document.addEventListener("change", (ev) => {
    const el = ev.target;
    if (el.id === "userSelect") { S.user = el.value; try { localStorage.setItem("gtcc.user", S.user); } catch (e) {} render(); }
    else if (el.id === "collSel") { S.collection = el.value; render(); }
    else if (el.id === "auditFilter") { S.auditFilter = el.value; render(); }
    else if (el.dataset.filter) { S.filters[el.dataset.filter] = el.type === "checkbox" ? (el.checked ? "1" : "") : el.value; render(); }
  });
  $("#langToggle").addEventListener("click", () => { S.lang = S.lang === "en" ? "ar" : "en"; try { localStorage.setItem("gtcc.lang", S.lang); } catch (e) {} render(); });
  async function boot() {
    const a = await GTCCAuth.init();
    S.authMode = a.mode;
    if (a.mode === "entra") {
      $("#who").innerHTML = "";  // no demo identity picker when real sign-in is in force
      document.querySelectorAll('[data-tab="walkthrough"]').forEach((el) => { el.hidden = true; });
      if (S.tab === "walkthrough") S.tab = "queue";  // the scripted walkthrough impersonates demo users
      if (!a.token) return signInScreen(a.error);
      try { S.me = await api("GET", "me"); S.user = S.me.id; }
      catch (e) { return signInScreen(e.message); }  // e.g. no_app_role, user_not_provisioned: refused by the server
      document.body.classList.remove("signed-out");
    }
    await render();
  }
  boot().catch((e) => toast(e.message, true));
})();
