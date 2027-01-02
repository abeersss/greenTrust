"""Run the configured local model (via LocalModelEngine) on the fictional documents and compare
against expectations that were written down before the run.

    python tools/model_eval.py --expected evidence/2026-12-03/model_eval_expected.json \
        --out evidence/2026-12-03/model_eval_result.json [--model qwen2.5:3b-instruct]

Requires a local Ollama server on 127.0.0.1:11434 with the model pulled. Nothing here talks to
any other host. Document text is sent only to the loopback model endpoint and is not written to
the output file (only file names, levels, rule ids, flags and timings).
"""
import argparse
import json
import os
import sys
import tempfile
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from gtcc import seed  # noqa: E402
from gtcc.inference import LocalModelEngine, RulesEngine  # noqa: E402
from gtcc.extract import Unreadable, extract_text  # noqa: E402


def model_info(url, model):
    req = urllib.request.Request(url + "/api/show", data=json.dumps({"model": model}).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        d = json.loads(r.read())
    with urllib.request.urlopen(url + "/api/version", timeout=10) as r:
        ver = json.loads(r.read()).get("version")
    tags = json.loads(urllib.request.urlopen(url + "/api/tags", timeout=10).read())
    digest = next((m.get("digest") for m in tags.get("models", []) if m.get("name") == model or m.get("model") == model), None)
    det = d.get("details", {})
    return {"model": model, "digest": digest, "ollama_version": ver, "family": det.get("family"),
            "parameter_size": det.get("parameter_size"), "quantization": det.get("quantization_level")}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--expected", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="qwen2.5:3b-instruct")
    ap.add_argument("--url", default="http://127.0.0.1:11434")
    a = ap.parse_args()
    expected = json.load(open(a.expected, encoding="utf-8"))["expected"]

    with tempfile.TemporaryDirectory() as d:
        s = seed.reset(os.path.join(d, "eval.sqlite3"))
        seed.resolve_and_approve_sample_policy(s)
        pol = s.current_policy()
        s.db.close()

    model = LocalModelEngine(a.url, a.model, timeout=300)
    if not model.available():
        print("Local model endpoint not reachable:", a.url)
        sys.exit(2)
    rules = RulesEngine()
    files = [(os.path.join(ROOT, "sample_data", "documents", f), f) for f in sorted(os.listdir(os.path.join(ROOT, "sample_data", "documents")))
             if f != "customer_list_v2.txt"]
    files += [(os.path.join(ROOT, "sample_data", "local_folder_demo", f), f) for f in sorted(os.listdir(os.path.join(ROOT, "sample_data", "local_folder_demo")))
              if not f.startswith(".")]
    rows = []
    for path, name in files:
        key = "customer_list.txt" if name == "customer_list_v1.txt" else name
        exp = expected.get(key)
        row = {"file": key, "expected_level": exp and exp["level"], "expected_review": bool(exp and exp.get("review"))}
        with open(path, "rb") as fh:
            data = fh.read()
        try:
            text = extract_text(name, data)
        except Unreadable as e:
            row.update(unreadable=e.code, model_called=False, final_level=None, flags=["unreadable"], routed_to_review=True)
            row["pass"] = row["expected_level"] is None and row["expected_review"]
            rows.append(row)
            continue
        t0 = time.time()
        try:
            res = model.propose(text, pol)
            row["error"] = None
        except Exception as e:  # noqa
            res, row["error"] = {"method": "error", "flags": [], "level_id": None}, f"{type(e).__name__}: {e}"
        row["seconds"] = round(time.time() - t0, 1)
        base = rules.propose(text, pol)
        row.update(model_called=True, method=res.get("method"), model_suggestion=res.get("model_suggestion"),
                   rules_level=base["level_id"], final_level=res.get("level_id"), flags=res.get("flags"),
                   routed_to_review=bool(set(res.get("flags") or []) & {"ambiguous", "conflict", "model_rules_disagree", "model_unverifiable"}))
        sug = (res.get("model_suggestion") or {}).get("level_id")
        row["model_matches_expected"] = sug == row["expected_level"]
        row["pass"] = row["final_level"] == row["expected_level"] and (row["routed_to_review"] or not row["expected_review"])
        rows.append(row)
        print(f"{key:34} expected={row['expected_level']!s:16} model={sug!s:16} final={row['final_level']!s:16} "
              f"flags={','.join(row['flags'] or [])} {row['seconds']}s", flush=True)
    out = {"run_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "environment": "local container, CPU only (4 vCPU, 15 GB RAM)",
           "model": model_info(a.url, a.model), "endpoint": a.url, "rows": rows,
           "summary": {"documents": len(rows), "pass": sum(r["pass"] for r in rows),
                       "model_suggestion_matches_expected": sum(1 for r in rows if r.get("model_matches_expected")),
                       "model_called": sum(1 for r in rows if r.get("model_called")),
                       "errors": [r["file"] for r in rows if r.get("error")]}}
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(json.dumps(out["summary"], ensure_ascii=False))


if __name__ == "__main__":
    main()
