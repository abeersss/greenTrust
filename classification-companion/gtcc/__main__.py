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
    sp.add_argument("--auth", choices=["demo", "entra"], default="demo")
    sp.add_argument("--tenant-id", help="entra mode: directory (tenant) id")
    sp.add_argument("--audience", action="append", help="entra mode: accepted aud values (API client id and/or App ID URI)")
    for p in (sp, sub.add_parser("demo", help="reset and run the scripted end-to-end walkthrough")):
        p.add_argument("--engine", choices=["rules", "local-model"], default="rules")
        p.add_argument("--model", default="qwen2.5:3b-instruct")
        p.add_argument("--model-url", default="http://127.0.0.1:11434")
    sub.add_parser("reset", help="delete local data and reseed the fictional demo")
    sub.add_parser("verify-offline", help="static + runtime checks that the app makes no outbound connections")
    sub.add_parser("check-audit", help="verify the audit hash chain")
    gp = sub.add_parser("add-graph-collection", help="register ONE SharePoint library for read-only scanning (pilot)")
    gp.add_argument("--config", required=True, help="JSON: tenant_id, client_id, site_id, drive_id, credential{type,...}; no secrets")
    gp.add_argument("--name", required=True)
    gp.add_argument("--steward", default="u-steward-sara")
    gp.add_argument("--owner", default="u-owner-noura")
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
    elif args.cmd == "add-graph-collection":
        import json
        from .service import Service
        with open(args.config, encoding="utf-8") as f:
            cfg = json.load(f)
        s = Service(args.db, seed.BASE_DIR)
        c = s.add_graph_collection(s.person("u-admin"), args.name, cfg, args.steward, args.owner)
        print(f"Added read-only Graph collection {c['id']} (drive {cfg['drive_id']}). Secrets are read from the environment/certificate at scan time.")
    elif args.cmd == "verify-offline":
        from .offline import verify
        sys.exit(0 if verify(args.db) else 1)
    else:
        from .server import serve
        if not os.path.exists(args.db):
            seed.reset(args.db, _engine(args))
        validator = None
        if getattr(args, "auth", "demo") == "entra":
            from .auth import EntraValidator
            if not args.tenant_id or not args.audience:
                ap.error("--auth entra needs --tenant-id and --audience")
            validator = EntraValidator(args.tenant_id, args.audience)
        serve(args.db, getattr(args, "port", 8765), _engine(args), validator)


if __name__ == "__main__":
    main()
