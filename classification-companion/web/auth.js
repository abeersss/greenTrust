/* Browser sign-in for entra mode: OAuth 2.0 authorization code flow with PKCE (S256) against the
   authority the server publishes at /api/auth-config. No library, no client secret, no hard-coded
   identity-provider URL. The access token lives in sessionStorage for this tab only and is sent as
   a Bearer token; every authorization decision is made by the server. */
(function () {
  "use strict";
  const KEY = "gtcc.auth";
  let cfg = null;

  const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const rand = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));
  const ss = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const redirectUri = () => window.location.origin + "/";

  async function login() {
    const verifier = rand(32);
    const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    const state = rand(16), nonce = rand(16);
    ss.set(KEY + ".pending", { verifier, state, nonce });
    const q = new URLSearchParams({ client_id: cfg.client_id, response_type: "code", redirect_uri: redirectUri(), response_mode: "query",
      scope: cfg.scopes.join(" "), state, nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account" });
    window.location.assign(cfg.authority + "/oauth2/v2.0/authorize?" + q.toString());
  }

  async function handleRedirect() {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("code") && !params.has("error")) return null;
    const pending = ss.get(KEY + ".pending");
    ss.del(KEY + ".pending");
    window.history.replaceState(null, "", window.location.pathname);  // never leave the code in the address bar
    if (params.has("error")) throw new Error("sign_in_" + params.get("error"));
    if (!pending || params.get("state") !== pending.state) throw new Error("sign_in_state_mismatch");
    const body = new URLSearchParams({ client_id: cfg.client_id, grant_type: "authorization_code", code: params.get("code"),
      redirect_uri: redirectUri(), code_verifier: pending.verifier, scope: cfg.scopes.join(" ") });
    const r = await fetch(cfg.authority + "/oauth2/v2.0/token", { method: "POST", body,
      headers: { "Content-Type": "application/x-www-form-urlencoded" } });
    const d = await r.json();
    if (!r.ok || !d.access_token) throw new Error("sign_in_token_" + (d.error || r.status));
    const tok = { access_token: d.access_token, expires_at: Date.now() + (Number(d.expires_in) || 3600) * 1000 };
    ss.set(KEY, tok);
    return tok;
  }

  function token() {
    const t = ss.get(KEY);
    if (!t || Date.now() > t.expires_at - 60000) { ss.del(KEY); return null; }
    return t.access_token;
  }

  function logout() {
    ss.del(KEY);
    const q = new URLSearchParams({ post_logout_redirect_uri: redirectUri() });
    window.location.assign(cfg.authority + "/oauth2/v2.0/logout?" + q.toString());
  }

  /* Returns {mode:"demo"} or {mode:"entra", token|null, error?}. */
  async function init() {
    const r = await fetch("/api/auth-config");
    cfg = await r.json();
    if (cfg.mode !== "entra") return { mode: "demo" };
    if (!cfg.authority) return { mode: "entra", token: null, error: "browser_sign_in_not_configured" };
    try { await handleRedirect(); } catch (e) { return { mode: "entra", token: null, error: e.message }; }
    return { mode: "entra", token: token() };
  }

  window.GTCCAuth = { init, login, logout, token };
})();
