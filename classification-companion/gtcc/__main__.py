"""CLI: python -m gtcc [serve|reset|demo|verify-offline|check-audit]"""
import argparse
import os
import sys

from . import seed

DEFAULT_DB = os.environ.get("GTCC_DB", os.path.join(seed.BASE_DIR, "data", "gtcc.sqlite3"))


def _engine(args):
    if getattr(args, "engine", "rules") == "local-model":
        return {"engine": "local-model", "model": args.model, "model_url": args.model_url}
    return {"engine": "rules"}


def main(argv=None):
    ap = argparse.ArgumentParser(prog="gtcc", description="GreenTrust Classification Companion (local simulation)")
    ap.add_argument("--db", default=DEFAULT_DB)
    sub = ap.add_subparsers(dest="cmd")
    sp = sub.add_parser("serve", help="start the local web app (127.0.0.1 only)")
    sp.add_argument("--port", type=int, default=8765)
    for p in (sp, sub.add_parser("demo", help="reset and run the scripted end-to-end walkthrough")):
        p.add_argument("--engine", choices=["rules", "local-model"], default="rules")
        p.add_argument("--model", default="qwen2.5:3b-instruct")
        p.add_argument("--model-url", default="http://127.0.0.1:11434")
    sub.add_parser("reset", help="delete local data and reseed the fictional demo")
    sub.add_parser("verify-offline", help="static + runtime checks that the app makes no outbound connections")
    sub.add_parser("check-audit", help="verify the audit hash chain")
    args = ap.parse_args(argv)
    if sys.stdout.encoding and sys.stdout.encoding.lower() not in ("utf-8", "utf8"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    if args.cmd == "reset":
        seed.reset(args.db)
        print(f"Demo data reset at {args.db}. Source files were not modified.")
    elif args.cmd == "demo":
        s = seed.reset(args.db, _engine(args))
        seed.run_demo(s)
    elif args.cmd == "check-audit":
        from .service import Service
        print(Service(args.db, seed.BASE_DIR).verify_audit_chain())
    elif args.cmd == "verify-offline":
        from .offline import verify
        sys.exit(0 if verify(args.db) else 1)
    else:
        from .server import serve
        if not os.path.exists(args.db):
            seed.reset(args.db, _engine(args))
        serve(args.db, getattr(args, "port", 8765), _engine(args))


if __name__ == "__main__":
    main()
