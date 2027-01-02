import unittest

from gtcc import policy, textnorm
from gtcc.seed import LEVELS, read_sample_policy
from gtcc.service import Invalid
from tests.helpers import fresh


def extract(en=None, ar=None, levels=LEVELS):
    src = []
    if en is not None:
        src.append({"lang": "en", "text": en})
    if ar is not None:
        src.append({"lang": "ar", "text": ar})
    return policy.extract_rules(src, levels)


class TestNormalization(unittest.TestCase):
    def test_arabic_prefix_and_letter_forms(self):
        self.assertEqual(textnorm.tokens("الميزانية"), textnorm.tokens("ميزانيه"))
        self.assertEqual(textnorm.tokens("أرقام"), textnorm.tokens("ارقام"))
        self.assertTrue(textnorm.contains_phrase(textnorm.tokens("نص فيه رقمُ الهويةِ الوطنية هنا"), textnorm.tokens("رقم الهوية الوطنية")))

    def test_english_phrase_is_token_based(self):
        self.assertFalse(textnorm.contains_phrase(textnorm.tokens("budgetary notes"), textnorm.tokens("budget")))


class TestExtraction(unittest.TestCase):
    def setUp(self):
        self.ext = extract(read_sample_policy("en"), read_sample_policy("ar"))
        self.rules = {r["id"]: r for r in self.ext["rules"]}

    def test_only_rules_section_becomes_rules(self):
        self.assertEqual(sorted(self.rules, key=lambda r: [int(x) for x in r[1:].split(".")]),
                         ["R3.%d" % i for i in range(1, 11)])

    def test_bilingual_clauses_merge_with_source_text(self):
        r = self.rules["R3.1"]
        self.assertEqual(r["level_id"], "confidential")
        self.assertEqual({s["lang"] for s in r["sources"]}, {"en", "ar"})
        self.assertIn("salary", r["keywords"])
        self.assertIn("رقم الآيبان", r["keywords"])
        self.assertTrue(all(s["text"] and s["clause_ref"].startswith("§3.1") for s in r["sources"]))

    def test_custom_level_detected_in_both_languages(self):
        self.assertEqual(self.rules["R3.3"]["level_id"], "board_restricted")
        self.assertEqual(len(self.rules["R3.3"]["sources"]), 2)

    def test_default_clause(self):
        self.assertEqual(self.rules["R3.10"]["rule_type"], "default")
        self.assertEqual(self.rules["R3.10"]["level_id"], "internal")

    def test_unclear_and_conflict_flags(self):
        ids = {f["id"] for f in self.ext["flags"]}
        self.assertIn("F-unclear-R3.9", ids)
        self.assertIn("F-conflict-R3.6-R3.7", ids)
        unclear = next(f for f in self.ext["flags"] if f["id"] == "F-unclear-R3.9")
        self.assertIn("no_level", unclear["issues"])
        self.assertTrue(unclear["vague_terms"])

    def test_translation_mismatch_is_flagged(self):
        ar = read_sample_policy("ar").replace("«بيان صحفي» أو «للنشر الفوري» على أنها عام", "«بيان صحفي» أو «للنشر الفوري» على أنها داخلي")
        ext = extract(read_sample_policy("en"), ar)
        self.assertIn("F-translation-R3.4", {f["id"] for f in ext["flags"]})

    def test_arabic_only_policy(self):
        ext = extract(ar=read_sample_policy("ar"))
        rules = {r["id"]: r for r in ext["rules"]}
        self.assertEqual(rules["R3.2"]["level_id"], "confidential")
        self.assertIn("F-conflict-R3.6-R3.7", {f["id"] for f in ext["flags"]})

    def test_custom_level_names(self):
        levels = [dict(l) for l in LEVELS] + [{"id": "personal", "name_en": "Personal Data", "name_ar": "بيانات شخصية", "rank": 5, "aliases": []}]
        ext = extract("## 3. Rules\n3.1 Documents containing \"medical record\" must be classified as Personal Data.\n", levels=levels)
        self.assertEqual(ext["rules"][0]["level_id"], "personal")
        self.assertEqual(ext["rules"][0]["keywords"], ["medical record"])

    def test_unquoted_indicators_fallback(self):
        ext = extract("3.1 Documents containing salary slips or bank statements must be classified as Confidential.\n")
        self.assertEqual(ext["rules"][0]["keywords"], ["salary slips", "bank statements"])


class TestApprovalWorkflow(unittest.TestCase):
    def test_cannot_approve_with_open_flags_then_versioned(self):
        s = fresh(approved=False)
        admin = s.person("u-admin")
        with self.assertRaises(Invalid) as cm:
            s.approve_draft(admin)
        self.assertIn("F-unclear-R3.9", str(cm.exception))
        s.update_rule(admin, "R3.9", {"enabled": False})  # editing also resolves the unclear rule
        s.resolve_flag(admin, "F-conflict-R3.6-R3.7", "route_to_review", "clarify later")
        v1 = s.approve_draft(admin, "ok")
        self.assertEqual(v1["version_no"], 1)
        s.draft_from_current(admin)
        s.update_rule(admin, "R3.4", {"keywords": ["press release", "media statement"]})
        v2 = s.approve_draft(admin)
        self.assertEqual(v2["version_no"], 2)
        self.assertNotEqual(v1["rules_hash"], v2["rules_hash"])
        statuses = [h["status"] for h in s.policy_overview()["history"]]
        self.assertEqual(statuses, ["approved", "superseded"])

    def test_only_admin_edits_policy(self):
        from gtcc.service import Forbidden
        s = fresh(approved=False)
        for pid in ("u-champion", "u-steward-sara", "u-owner-noura", "u-auditor"):
            with self.assertRaises(Forbidden):
                s.approve_draft(s.person(pid))

    def test_edit_rule_level_and_patterns(self):
        s = fresh(approved=False)
        admin = s.person("u-admin")
        d = s.update_rule(admin, "R3.9", {"level_id": "confidential", "keywords": ["sensitive material"], "patterns": [r"\bSA\d{2}\b"]})
        self.assertNotIn("F-unclear-R3.9", {f["id"] for f in d["flags"]})
        with self.assertRaises(Invalid):
            s.update_rule(admin, "R3.9", {"patterns": ["("]})


if __name__ == "__main__":
    unittest.main()
