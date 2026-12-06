"""Bilingual (Arabic/English) text normalization used for rule matching.

Deterministic and dependency-free. Arabic: strip diacritics/tatweel, unify alef/yaa/taa marbuta
forms and apply a light prefix strip (al-, wal-, bil-, lil-) so "الميزانية" and "ميزانية" match.
"""
import re
import unicodedata

_AR_DIACRITICS = re.compile("[ؐ-ًؚ-ٰٟۖ-ۭـ]")
_TOKEN = re.compile(r"[\w؀-ۿ]+", re.UNICODE)
_AR_PREFIXES = ("وال", "بال", "فال", "كال", "لل", "ال")


def normalize_char_forms(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = _AR_DIACRITICS.sub("", text)
    text = re.sub("[إأآٱ]", "ا", text)
    text = text.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return text.lower()


def _strip_ar_prefix(tok: str) -> str:
    if not re.search("[؀-ۿ]", tok):
        return tok
    for p in _AR_PREFIXES:
        if tok.startswith(p) and len(tok) - len(p) >= 3:
            return tok[len(p):]
    return tok


def tokens(text: str) -> list:
    return [_strip_ar_prefix(t) for t in _TOKEN.findall(normalize_char_forms(text))]


def contains_phrase(doc_tokens: list, phrase_tokens: list) -> bool:
    n = len(phrase_tokens)
    if n == 0:
        return False
    first = phrase_tokens[0]
    for i, t in enumerate(doc_tokens):
        if t == first and doc_tokens[i:i + n] == phrase_tokens:
            return True
    return False


def is_arabic(text: str) -> bool:
    letters = [c for c in text if c.isalpha()]
    if not letters:
        return False
    return sum(1 for c in letters if "؀" <= c <= "ۿ") / len(letters) > 0.3
