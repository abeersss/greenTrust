import hashlib
import os
import tempfile

from gtcc import seed

BASE = seed.BASE_DIR


def fresh(approved=True):
    d = tempfile.mkdtemp(prefix="gtcc-test-")
    s = seed.reset(os.path.join(d, "t.sqlite3"))
    if approved:
        seed.resolve_and_approve_sample_policy(s)
    return s


def scanned():
    s = fresh()
    run = s.scan(s.person("u-champion"), "mock-sp")
    by_name = {p["asset"]["name"]: p for p in s.results(run["scan_run_id"])["proposals"]}
    return s, by_name


def tree_hashes(folder):
    out = {}
    for root, _, files in os.walk(folder):
        for f in files:
            p = os.path.join(root, f)
            with open(p, "rb") as fh:
                out[os.path.relpath(p, folder)] = hashlib.sha256(fh.read()).hexdigest()
    return out
