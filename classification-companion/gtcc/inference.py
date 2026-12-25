"""Replaceable inference interface.

`RulesEngine` (default) is deterministic: it applies the administrator-approved rules only.
`LocalModelEngine` is optional: it asks a model served on THIS machine (Ollama on 127.0.0.1) to
pick a level, but the answer is only accepted if it cites an approved rule for that level and
agrees with the rules baseline; otherwise the file is flagged for review. Non-loopback model URLs
are refused so document text cannot leave the machine through this path.

Neither engine applies labels. Engines return a proposal dict; nothing else.
"""
import json
import re
import urllib.request
from urllib.parse import urlparse

from . import textnorm

LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}


class InferenceEngine:
    name = "abstract"

    def describe(self) -> dict:
        raise NotImplementedError

    def propose(self, text: str, policy: dict) -> dict:
        raise NotImplementedError


def _rank(policy, level_id):
    for lv in policy["levels"]:
        if lv["id"] == level_id:
            return lv["rank"]
    return -1


class RulesEngine(InferenceEngine):
    name = "rules"

    def describe(self):
        return {"engine": "rules", "label": "Rules baseline (deterministic, no AI model)", "model": None}

    def propose(self, text, policy):
        doc = textnorm.tokens(text)
        matched = []
        for r in policy["rules"]:
            if not r["enabled"] or r["rule_type"] != "match" or not r.get("level_id"):
                continue
            hits = [k for k in r["keywords"] if textnorm.contains_phrase(doc, textnorm.tokens(k))]
            pattern_hits = 0
            for p in r.get("patterns", []):
                try:
                    if re.search(p, text):
                        pattern_hits += 1
                except re.error:
                    pass
            if hits or pattern_hits:
                # Only the policy's own indicator phrases are kept, never document text.
                matched.append({"rule_id": r["id"], "level_id": r["level_id"], "indicators": hits, "pattern_hits": pattern_hits})

        out = {"method": "rules", "matched": matched, "flags": [], "reason_code": None, "level_id": None, "rule_ids": []}
        if not matched:
            default = next((r for r in policy["rules"] if r["enabled"] and r["rule_type"] == "default" and r.get("level_id")), None)
            out["flags"].append("ambiguous")
            if default:
                out.update(level_id=default["level_id"], rule_ids=[default["id"]], reason_code="only_default_clause")
            else:
                out.update(reason_code="no_rule_matched")
            return out

        levels = {m["level_id"] for m in matched}
        if len(levels) == 1:
            lid = matched[0]["level_id"]
            out.update(level_id=lid, rule_ids=[m["rule_id"] for m in matched], reason_code="rule_match")
            return out

        # Several levels matched. Look for policy conflicts the administrator chose to route to review.
        matched_ids = {m["rule_id"] for m in matched}
        conflict_flags = [f for f in policy.get("flags", []) if f["kind"] == "conflict" and len(f["rule_ids"]) == 2
                          and set(f["rule_ids"]) <= matched_ids]
        preferred = None
        for f in conflict_flags:
            res = (f.get("resolution") or {}).get("action")
            if res == "route_to_review":
                out["flags"].append("conflict")
                out["conflict_rule_ids"] = f["rule_ids"]
            elif res and res.startswith("prefer_rule:"):
                preferred = res.split(":", 1)[1]
        if preferred and preferred in matched_ids and "conflict" not in out["flags"]:
            lid = next(m["level_id"] for m in matched if m["rule_id"] == preferred)
        else:
            lid = max(levels, key=lambda l: _rank(policy, l))
        out.update(level_id=lid, rule_ids=[m["rule_id"] for m in matched if m["level_id"] == lid],
                   reason_code="conflicting_rules" if "conflict" in out["flags"] else "highest_of_multiple")
        return out


class LocalModelEngine(InferenceEngine):
    """Optional. Requires a local Ollama server; falls back to rules if unreachable."""

    name = "local-model"

    def __init__(self, url="http://127.0.0.1:11434", model="qwen2.5:3b-instruct", timeout=60):
        host = urlparse(url).hostname
        if host not in LOOPBACK_HOSTS:
            raise ValueError(f"Refusing non-loopback model endpoint {host!r}: inference must stay on this machine")
        self.url, self.model, self.timeout = url.rstrip("/"), model, timeout
        self.rules = RulesEngine()

    def describe(self):
        return {"engine": "local-model", "label": f"Local model ({self.model} via {self.url}) checked against rules", "model": self.model}

    def available(self) -> bool:
        try:
            with urllib.request.urlopen(self.url + "/api/tags", timeout=2) as r:
                return r.status == 200
        except Exception:
            return False

    def _ask(self, text, policy):
        rules_desc = "\n".join(
            f"- {r['id']}: level={r['level_id']} indicators={r['keywords']}" for r in policy["rules"] if r["enabled"] and r.get("level_id"))
        levels = ", ".join(lv["id"] for lv in policy["levels"])
        prompt = (
            "You classify documents using ONLY the approved rules below. Answer JSON "
            '{"level_id": "...", "rule_id": "...", "reason": "<=20 words, no quotes from the document"}.\n'
            f"Levels: {levels}\nApproved rules:\n{rules_desc}\n\nDocument:\n{text[:6000]}"
        )
        body = json.dumps({"model": self.model, "prompt": prompt, "stream": False, "format": "json",
                           "options": {"temperature": 0}}).encode()
        req = urllib.request.Request(self.url + "/api/generate", data=body, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=self.timeout) as r:
            return json.loads(json.loads(r.read())["response"])

    def propose(self, text, policy):
        base = self.rules.propose(text, policy)
        try:
            ans = self._ask(text, policy)
        except Exception:
            base["method"] = "rules (local model unavailable — fell back)"
            return base
        rule = next((r for r in policy["rules"] if r["id"] == ans.get("rule_id")), None)
        base["method"] = "local-model+rules"
        base["model_suggestion"] = {"level_id": ans.get("level_id"), "rule_id": ans.get("rule_id")}
        if not rule or rule.get("level_id") != ans.get("level_id"):
            base["flags"].append("model_unverifiable")
        elif ans.get("level_id") != base["level_id"]:
            base["flags"].append("model_rules_disagree")
        return base


def make_engine(config: dict) -> InferenceEngine:
    if config.get("engine") == "local-model":
        eng = LocalModelEngine(config.get("model_url", "http://127.0.0.1:11434"), config.get("model", "qwen2.5:3b-instruct"))
        return eng
    return RulesEngine()
