"""Policy text -> candidate rules (rules-based extractor, no AI model).

Pipeline:
  1. split each source text (EN and/or AR) into numbered clauses, tracking section headings;
  2. inside the "rules" section (or everywhere if no such heading exists), turn each clause into a
     candidate rule: target level, indicator phrases, rule type (match/default);
  3. merge EN/AR clauses with the same number into one rule (bilingual keywords);
  4. flag problems the administrator must resolve before approval:
       - unclear: no level, several levels, no indicators, or vague wording;
       - conflict: two rules with different levels whose indicators overlap (one phrase contains
         the other), or EN/AR versions of one clause that disagree on the level.

Every candidate keeps the exact source clause text so the reviewer can trace it.
"""
import hashlib
import re

from . import textnorm

CLAUSE_RE = re.compile(r"^\s*(\d+(?:\.\d+)+)[.)]?\s+(.*\S)\s*$")
HEADING_RE = re.compile(r"^\s*#{1,6}\s*(.*\S)\s*$|^\s*(\d+)[.)]\s+(.*\S)\s*$")
QUOTED_RE = re.compile(r"\"([^\"]+)\"|“([^”]+)”|«([^»]+)»")
RULE_SECTION_WORDS = ("rule", "قواعد", "قاعدة")
DEFAULT_WORDS = ("defaults to", "by default", "default classification", "افتراضيا", "افتراضياً")
VAGUE_WORDS = ("sensitive", "as appropriate", "where necessary", "if needed", "generally", "may be",
               "حسب الاقتضاء", "عند الحاجة", "الحساسة", "حساسة", "قد")
UNQUOTED_START = ("containing", "that contain", "that include", "mentioning", "تحتوي على", "تتضمن")
UNQUOTED_END = (" must", " should", " shall", " are ", " is ", "على أنها", "يجب")
SPLIT_RE = re.compile(r",|،|\bor\b|\band\b|\sأو\s|\sو\s")


def split_clauses(text: str, lang: str) -> list:
    """Return [{number, text, section, in_rules_section, lang}] for every numbered clause."""
    clauses, section = [], ""
    has_rules_heading = any(
        (m := HEADING_RE.match(line)) and any(w in (m.group(1) or m.group(3) or "").lower() for w in RULE_SECTION_WORDS)
        for line in text.splitlines()
    )
    for line in text.splitlines():
        m = CLAUSE_RE.match(line)
        if m:
            clauses.append({
                "number": m.group(1), "text": m.group(2).strip(), "section": section, "lang": lang,
                "in_rules_section": (not has_rules_heading) or any(w in section.lower() for w in RULE_SECTION_WORDS),
            })
            continue
        h = HEADING_RE.match(line)
        if h:
            section = (h.group(1) or h.group(3) or "").strip()
    return clauses


def _strip_quotes(text):
    return QUOTED_RE.sub(" ", text)


def detect_levels(text: str, levels: list) -> list:
    """Level ids whose name/alias appears in the clause (outside quoted indicator phrases)."""
    toks = textnorm.tokens(_strip_quotes(text))
    found = []
    # Longest names first so "Board Restricted" wins over a shorter alias contained in it.
    names = []
    for lv in levels:
        for n in [lv["name_en"], lv["name_ar"], *lv.get("aliases", [])]:
            if n:
                names.append((len(textnorm.tokens(n)), textnorm.tokens(n), lv["id"]))
    names.sort(key=lambda x: -x[0])
    consumed = list(toks)
    for _, ntoks, lid in names:
        if textnorm.contains_phrase(consumed, ntoks):
            if lid not in found:
                found.append(lid)
            # blank out the matched span so contained aliases don't double-count
            for i in range(len(consumed) - len(ntoks) + 1):
                if consumed[i:i + len(ntoks)] == ntoks:
                    consumed[i:i + len(ntoks)] = ["\0"] * len(ntoks)
    return found


def extract_indicators(text: str) -> list:
    quoted = [next(g for g in m.groups() if g) for m in QUOTED_RE.finditer(text)]
    if quoted:
        return [q.strip() for q in quoted if q.strip()]
    low = text.lower()
    for start in UNQUOTED_START:
        i = low.find(start)
        if i >= 0:
            rest = text[i + len(start):]
            end = min([rest.lower().find(e) for e in UNQUOTED_END if rest.lower().find(e) >= 0] or [len(rest)])
            parts = [p.strip(" .:;") for p in SPLIT_RE.split(rest[:end])]
            return [p for p in parts if p and len(p) > 2]
    return []


def candidate_from_clause(clause: dict, levels: list) -> dict:
    text = clause["text"]
    low = textnorm.normalize_char_forms(text)
    level_ids = detect_levels(text, levels)
    indicators = extract_indicators(text)
    is_default = any(textnorm.normalize_char_forms(w) in low for w in DEFAULT_WORDS)
    vague = [w for w in VAGUE_WORDS if re.search(r"(^|\W)" + re.escape(textnorm.normalize_char_forms(w)) + r"($|\W)", low)]
    issues = []
    if not level_ids:
        issues.append("no_level")
    elif len(level_ids) > 1:
        issues.append("multiple_levels")
    if not indicators and not is_default:
        issues.append("no_indicators")
    if vague and not indicators:
        issues.append("vague_wording")
    return {
        "level_id": level_ids[0] if len(level_ids) == 1 else None,
        "level_candidates": level_ids,
        "keywords": [] if is_default else indicators,
        "rule_type": "default" if is_default else "match",
        "issues": issues,
        "vague_terms": vague,
    }


def extract_rules(sources: list, levels: list) -> dict:
    """sources: [{lang, text}]. Returns {rules, flags, context_clauses}."""
    by_number = {}
    context = []
    for src in sources:
        for c in split_clauses(src["text"], src["lang"]):
            if not c["in_rules_section"]:
                context.append({"number": c["number"], "lang": c["lang"], "section": c["section"]})
                continue
            cand = candidate_from_clause(c, levels)
            by_number.setdefault(c["number"], []).append((c, cand))

    rules, flags = [], []
    for number in sorted(by_number, key=lambda n: [int(x) for x in n.split(".")]):
        entries = by_number[number]
        rid = "R" + number
        levels_seen = sorted({cand["level_id"] for _, cand in entries if cand["level_id"]})
        keywords = []
        for _, cand in entries:
            for k in cand["keywords"]:
                if k not in keywords:
                    keywords.append(k)
        issues = sorted({i for _, cand in entries for i in cand["issues"]})
        rule = {
            "id": rid,
            "clause_number": number,
            "sources": [{"lang": c["lang"], "clause_ref": f"§{number} ({c['lang'].upper()})", "text": c["text"]} for c, _ in entries],
            "level_id": levels_seen[0] if len(levels_seen) == 1 else None,
            "keywords": keywords,
            "patterns": [],
            "rule_type": entries[0][1]["rule_type"],
            "enabled": True,
            "extracted_by": "rules-extractor",
            "edited": False,
            "issues": issues,
        }
        rules.append(rule)
        if issues:
            vague = sorted({v for _, cand in entries for v in cand["vague_terms"]})
            flags.append({"id": f"F-unclear-{rid}", "kind": "unclear", "rule_ids": [rid], "issues": issues,
                          "vague_terms": vague, "resolution": None})
        if len(levels_seen) > 1:
            flags.append({"id": f"F-translation-{rid}", "kind": "conflict", "subkind": "translation_mismatch",
                          "rule_ids": [rid], "levels": levels_seen, "resolution": None})
    flags.extend(detect_conflicts(rules))
    return {"rules": rules, "flags": flags, "context_clauses": context}


def detect_conflicts(rules: list) -> list:
    """Pairs of enabled match-rules with different levels where one indicator contains another."""
    flags = []
    active = [r for r in rules if r["enabled"] and r["rule_type"] == "match" and r["level_id"]]
    for i, a in enumerate(active):
        for b in active[i + 1:]:
            if a["level_id"] == b["level_id"]:
                continue
            overlaps = []
            for ka in a["keywords"]:
                ta = textnorm.tokens(ka)
                for kb in b["keywords"]:
                    tb = textnorm.tokens(kb)
                    if textnorm.contains_phrase(ta, tb) or textnorm.contains_phrase(tb, ta):
                        overlaps.append([ka, kb])
            if overlaps:
                flags.append({"id": f"F-conflict-{a['id']}-{b['id']}", "kind": "conflict", "subkind": "overlapping_indicators",
                              "rule_ids": [a["id"], b["id"]], "overlaps": overlaps,
                              "levels": [a["level_id"], b["level_id"]], "resolution": None})
    return flags


def refresh_flags(rules: list, old_flags: list) -> list:
    """Recompute flags after admin edits, carrying over resolutions for flags that still apply."""
    old = {f["id"]: f for f in old_flags}
    flags = []
    for r in rules:
        issues = []
        if r["enabled"]:
            if not r.get("level_id"):
                issues.append("no_level")
            if r["rule_type"] == "match" and not r["keywords"] and not r.get("patterns"):
                issues.append("no_indicators")
        if not r.get("edited"):
            issues = sorted(set(issues) | set(r.get("issues", [])))
        if issues and r["enabled"]:
            fid = f"F-unclear-{r['id']}"
            flags.append({"id": fid, "kind": "unclear", "rule_ids": [r["id"]], "issues": issues,
                          "vague_terms": old.get(fid, {}).get("vague_terms", []),
                          "resolution": old.get(fid, {}).get("resolution")})
        tid = f"F-translation-{r['id']}"
        if tid in old and not r.get("edited"):
            flags.append(old[tid])
    for f in detect_conflicts(rules):
        if f["id"] in old:
            f["resolution"] = old[f["id"]].get("resolution")
        flags.append(f)
    return flags


def rules_hash(levels: list, rules: list) -> str:
    import json
    payload = json.dumps({"levels": levels, "rules": [{k: r[k] for k in ("id", "level_id", "keywords", "patterns", "rule_type", "enabled")} for r in rules]},
                         sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()
