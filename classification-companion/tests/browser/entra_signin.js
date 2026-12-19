// Drives the real web UI through browser sign-in against the SIMULATED identity provider
// (tests/fake_entra.py). Prints one JSON object with every observation. Run by tests/test_entra_browser.py.
const { chromium } = require("playwright");
const [APP, IDP, SHOT] = process.argv.slice(2);
const users = {
  sara: { oid: "oid-sara", name: "Sara (test)", roles: ["GTCC.Steward"] },
  omar: { oid: "oid-omar", name: "Omar (test)", roles: ["GTCC.Champion"] },
  norole: { oid: "oid-sara", name: "Sara (no role)", roles: [] },
  stranger: { oid: "oid-unknown", name: "Unprovisioned", roles: ["GTCC.Steward"] },
};
(async () => {
  const out = {}, errors = []; global.__errs = errors;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1100 } });
  const page = await ctx.newPage();
  global.__page = page;
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  const pick = (u) => page.request.get(`${IDP}/_test/next_user?user=${encodeURIComponent(JSON.stringify(users[u]))}`);
  const signIn = async (u) => {
    await pick(u);
    await page.goto(APP + "/");
    await page.click('[data-action="sign-in"]');
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(400);
  };
  const signOut = async () => { await page.click('[data-action="sign-out"]'); await page.waitForLoadState("networkidle"); await page.waitForTimeout(300); };
  const apiNoToken = (path) => page.evaluate(async (p) => (await fetch("/api/" + p, { headers: { "X-Demo-User": "u-admin" } })).status, path);

  // 1. Not signed in: sign-in screen; API refuses calls without a token even with the demo header.
  await page.goto(APP + "/");
  await page.waitForSelector('[data-action="sign-in"]');
  out.unauth = { signInShown: true, queueStatus: await apiNoToken("queue"), demoPickerVisible: await page.isVisible("#userSelect") };

  // 2. Steward signs in, sees their identity and role, confirms a proposal in the UI.
  await signIn("sara");
  await page.waitForSelector("#signedInAs");
  out.steward = { signedInAs: await page.innerText("#signedInAs"), urlHasCode: page.url().includes("code="),
                  tokenInLocalStorage: await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("gtcc.auth"))),
                  tokenInSessionStorage: await page.evaluate(() => !!sessionStorage.getItem("gtcc.auth")),
                  walkthroughHidden: await page.isHidden('[data-tab="walkthrough"]') };
  await page.click('[data-tab="queue"]');
  await page.waitForSelector("[data-proposal]");
  const card = page.locator("[data-proposal]", { hasText: "payroll_march_2026.docx" }).first();
  await card.locator('[data-action="decide"][data-kind="confirm"]').click();
  await page.waitForTimeout(600);
  out.steward.decideToast = await page.locator("#toast").innerText();
  out.steward.cardAfter = await page.locator("[data-proposal]", { hasText: "payroll_march_2026.docx" }).first().innerText();
  await page.screenshot({ path: SHOT });
  await signOut();
  out.afterSignOut = { signInShown: await page.isVisible('[data-action="sign-in"]'), sessionCleared: await page.evaluate(() => !sessionStorage.getItem("gtcc.auth")) };

  // 3. Champion: signed in, but the server refuses a review decision.
  await signIn("omar");
  await page.waitForSelector("#signedInAs");
  out.champion = { signedInAs: await page.innerText("#signedInAs") };
  await page.click('[data-tab="queue"]');
  await page.waitForSelector("[data-proposal]");
  const c2 = page.locator("[data-proposal]", { hasText: "board_minutes_q3_2026.md" }).first();
  await c2.locator('[data-f="reason"]').fill("champion attempt");
  await c2.locator('[data-action="decide"][data-kind="confirm"]').click();
  await page.waitForTimeout(600);
  out.champion.decideToast = await page.locator("#toast").innerText();
  await signOut();

  // 4. Signed in at the identity provider but no app role / not provisioned: refused by the server.
  for (const u of ["norole", "stranger"]) {
    await signIn(u);
    await page.waitForSelector("#signInError");
    out[u] = { error: await page.innerText("#signInError"), appVisible: await page.isVisible("#signedInAs") };
    await page.evaluate(() => sessionStorage.clear());
  }

  // 5. Forged redirect (state does not match this session): rejected before any token request.
  await page.goto(APP + "/?code=forged&state=wrong");
  await page.waitForSelector("#signInError");
  out.forged = { error: await page.innerText("#signInError") };

  out.errors = errors;
  console.log(JSON.stringify(out));
  await browser.close();
})().catch(async (e) => {
  let diag = {};
  try { diag = { errs: global.__errs, url: global.__page.url(), main: (await global.__page.innerText("body")).slice(0, 600) }; } catch (x) { /* ignore */ }
  console.log(JSON.stringify({ fatal: String(e).split("\n")[0], diag })); process.exit(1);
});
