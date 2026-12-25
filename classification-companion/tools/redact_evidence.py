"""Redact tenant identifiers from pilot evidence before it leaves the administrator's workstation.

    python tools/redact_evidence.py evidence/2026-12-10/*.json --out-dir evidence/2026-12-10/redacted

Replaces, consistently across every file in one run (the same value always gets the same placeholder):
  GUIDs (tenant, app, site, list, label and Graph request IDs)  -> guid-001, guid-002, ...
  SharePoint / onmicrosoft host names                           -> host-001.example
  Graph drive IDs (b!...) and driveItem IDs (01ABC...)          -> drive-001, item-001
  e-mail addresses / UPNs                                       -> user-001@redacted.example
  IPv4 addresses                                                -> ip-001
  sign-in log "location" objects and ipAddress/city/country/latitude/longitude fields -> "redacted"
Public Microsoft constants (Graph's app ID and the two Selected permission IDs) stay readable.

Because placeholders are consistent, a reviewer can still see that the returned label ID equals the
expected one (both become the same guid-NNN) and that a 403 came from the sibling library, without
learning the real IDs. The mapping back to real values is written ONLY to --map (default
pilot/redaction_map.json, git-ignored) so the administrator can quote a real Graph request ID to
Microsoft support. Never send or commit the map.

The run refuses to write anything if an input contains something that must never be in evidence:
a JWT, a PEM block, or a field named like a secret.
"""
import argparse
import json
import os
import re
import sys

KEEP = {
    "00000003-0000-0000-c000-000000000000",  # Microsoft Graph application ID (public constant)
    "883ea226-0bf2-4a8f-9f9d-92c9162a727d",  # Sites.Selected (application) permission ID
    "23c5a9bd-d900-4ecf-be26-a0689755d9e5",  # Lists.SelectedOperations.Selected (application) permission ID
}
PATTERNS = [  # order matters: hosts and e-mails before GUIDs (an e-mail domain is a host)
    ("user", re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"), "{}@redacted.example"),
    ("host", re.compile(r"\b[a-z0-9-]+(?:-my|-admin)?\.(?:sharepoint\.com|onmicrosoft\.com|sharepoint-df\.com)\b", re.I), "{}.example"),
    ("drive", re.compile(r"\bb![A-Za-z0-9_-]{20,}"), "{}"),
    ("item", re.compile(r"\b01[A-Z0-9]{32}\b"), "{}"),
    ("ip", re.compile(r"\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b"), "{}"),
    ("guid", re.compile(r"\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b"), "{}"),
]
FORBIDDEN = [
    ("jwt", re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.")),
    ("pem", re.compile(r"-----BEGIN [A-Z ]+-----")),
    ("secret_field", re.compile(r'"(?:client_secret|access_token|refresh_token|id_token|password|private_key)"\s*:', re.I)),
]


# Values redacted by field name (Entra sign-in log exports): network location and geography of the test user.
LOCATION_FIELDS = re.compile(r'("(?:ipAddress|ipAddressFromResourceProvider|city|countryOrRegion|latitude|longitude)"\s*:\s*)("(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?)')
LOCATION_OBJECT = re.compile(r'("location"\s*:\s*)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}')


class Redactor:
    def __init__(self, mapping=None):
        self.map = mapping or {}          # real value (lower-cased) -> placeholder
        self.counts = {}
        for ph in self.map.values():
            kind = ph.split("-")[0]
            n = int(re.search(r"(\d+)", ph).group(1))
            self.counts[kind] = max(self.counts.get(kind, 0), n)

    def _sub(self, kind, fmt):
        def repl(m):
            real = m.group(0)
            if real.lower() in KEEP:
                return real
            key = real.lower()
            if key not in self.map:
                self.counts[kind] = self.counts.get(kind, 0) + 1
                self.map[key] = fmt.format(f"{kind}-{self.counts[kind]:03d}")
            return self.map[key]
        return repl

    def text(self, s):
        s = LOCATION_OBJECT.sub(lambda m: m.group(1) + '"redacted"', s)
        s = LOCATION_FIELDS.sub(lambda m: m.group(1) + ('"redacted"' if m.group(2) not in ('""', "null") else m.group(2)), s)
        for kind, rx, fmt in PATTERNS:
            s = rx.sub(self._sub(kind, fmt), s)
        return s


def check_forbidden(name, raw):
    hits = [k for k, rx in FORBIDDEN if rx.search(raw)]
    if hits:
        raise SystemExit(f"REFUSED: {name} contains {', '.join(hits)}. Remove it at the source; nothing was written.")


def residue(s):
    """Anything that still looks like a real identifier after redaction."""
    left = [m.group(0) for _, rx, _ in PATTERNS for m in rx.finditer(s)]
    return [x for x in left if x.lower() not in KEEP and not re.fullmatch(r"(guid|item|drive|host|user|ip)-\d{3}.*", x)]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--map", default=os.path.join("pilot", "redaction_map.json"),
                    help="local-only mapping back to real values (keep in git-ignored pilot/)")
    a = ap.parse_args(argv)
    raws = {}
    for p in a.inputs:
        with open(p, encoding="utf-8") as f:
            raws[p] = f.read()
        check_forbidden(p, raws[p])
    mapping = {}
    if os.path.exists(a.map):
        with open(a.map, encoding="utf-8") as f:
            mapping = json.load(f)
    r = Redactor(mapping)
    out = {p: r.text(raw) for p, raw in raws.items()}
    for p, s in out.items():
        left = residue(s)
        if left:
            raise SystemExit(f"REFUSED: {p} still contains identifiers after redaction: {left[:3]}")
        json.loads(s)  # still valid JSON
    os.makedirs(a.out_dir, exist_ok=True)
    for p, s in out.items():
        with open(os.path.join(a.out_dir, os.path.basename(p)), "w", encoding="utf-8") as f:
            f.write(s)
    os.makedirs(os.path.dirname(a.map) or ".", exist_ok=True)
    with open(a.map, "w", encoding="utf-8") as f:
        json.dump(r.map, f, indent=1, sort_keys=True)
    print(f"Redacted {len(out)} file(s) into {a.out_dir}; {len(r.map)} values replaced. "
          f"Map kept locally at {a.map} (do not send or commit).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
