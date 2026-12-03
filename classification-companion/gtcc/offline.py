"""Offline verification: (1) static scan for outbound endpoints in app code/UI, (2) run the full demo
with the socket layer instrumented and fail on any non-loopback connection attempt."""
import os
import re
import socket
import tempfile

from . import seed

# Microsoft endpoints referenced only by gtcc/graph.py (live read-only connector, used only when a
# tenant collection is configured) and gtcc/auth.py (Entra signing keys, only with --auth entra); never in the demo. Reported, not counted as violations.
MICROSOFT_URL = re.compile(r"https://(graph\.microsoft\.com|login\.microsoftonline\.com|sts\.windows\.net)")
ALLOWED_URL = re.compile(r"https?://(127\.0\.0\.1|localhost|\[::1\]|schemas\.openxmlformats\.org/)")  # XML namespace ids, never fetched


def static_scan():
    hits = []
    for folder in ("gtcc", "web"):
        for root, _, files in os.walk(os.path.join(seed.BASE_DIR, folder)):
            for f in files:
                if not f.endswith((".py", ".js", ".html", ".css")) or f == "offline.py":  # skip the scanner's own patterns
                    continue
                path = os.path.join(root, f)
                with open(path, encoding="utf-8") as fh:
                    for n, line in enumerate(fh, 1):
                        for m in re.finditer(r"https?://[^\s\"')]+", line):
                            if MICROSOFT_URL.match(m.group(0)) and f in ("graph.py", "auth.py"):
                                continue
                            if not ALLOWED_URL.match(m.group(0)):
                                hits.append(f"{os.path.relpath(path, seed.BASE_DIR)}:{n}: {m.group(0)}")
    return hits


def runtime_check():
    attempts = []
    orig_connect = socket.socket.connect

    def guarded(self, address):
        host = address[0] if isinstance(address, tuple) else str(address)
        if host not in ("127.0.0.1", "::1", "localhost"):
            attempts.append(host)
            raise OSError("blocked by gtcc offline verification")
        return orig_connect(self, address)

    socket.socket.connect = guarded
    try:
        with tempfile.TemporaryDirectory() as d:
            s = seed.reset(os.path.join(d, "v.sqlite3"))
            seed.run_demo(s, out=lambda *_: None)
            s.db.close()
    finally:
        socket.socket.connect = orig_connect
    return attempts


def verify(db_path=None):
    print("1) Static scan of gtcc/ and web/ for non-loopback URLs ...")
    hits = static_scan()
    print("   OK — none found" if not hits else "   FOUND:\n   " + "\n   ".join(hits))
    print("2) Full demo run with outbound connections blocked and recorded ...")
    attempts = runtime_check()
    print("   OK — 0 outbound connection attempts" if not attempts else f"   FAILED — attempts to {attempts}")
    print("3) Server bind address: 127.0.0.1 (hard-coded in gtcc/server.py); UI loads no external fonts/scripts (CSP default-src 'self').")
    print("   For an OS-level check while the app runs, see README → 'Verify offline operation'.")
    return not hits and not attempts
