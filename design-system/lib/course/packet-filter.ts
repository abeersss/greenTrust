import type { Packet } from "./packets";

/** Small, safe subset of Wireshark display filters: protocol names, ==, !=, contains, joined by &&. */
const FIELDS: Record<string, (p: Packet) => (string | number | undefined)[]> = {
  "ip.src": (p) => [p.src],
  "ip.dst": (p) => [p.dst],
  "ip.addr": (p) => [p.src, p.dst],
  "tcp.port": (p) => [p.sp, p.dp],
  "tcp.srcport": (p) => [p.sp],
  "tcp.dstport": (p) => [p.dp],
  "tcp.flags.syn": (p) => [p.syn],
  "tcp.flags.ack": (p) => [p.ack],
  "http.request.method": (p) => [p.method],
  "dns.qry.name": (p) => [p.q],
  "dns.flags.response": (p) => [p.resp],
  "frame.number": (p) => [p.no],
};

export function compileFilter(input: string): ((p: Packet) => boolean) | null {
  const text = input.trim();
  if (!text) return () => true;
  const tests: ((p: Packet) => boolean)[] = [];
  for (const raw of text.split(/&&|\band\b/i)) {
    const part = raw.trim().replace(/^\((.*)\)$/, "$1");
    if (/^(dns|http|tcp|udp|ip)$/i.test(part)) {
      const want = part.toLowerCase();
      tests.push((p) => {
        if (want === "ip") return true;
        if (want === "tcp") return p.sp !== undefined;
        if (want === "udp") return p.sp === undefined;
        return p.proto.toLowerCase() === want;
      });
      continue;
    }
    const m = part.match(/^([a-z._]+)\s*(==|!=|contains|eq)\s*"?([^"]+?)"?$/i);
    const field = m ? FIELDS[m[1]!.toLowerCase()] : undefined;
    if (!m || !field) return null;
    const op = m[2]!.toLowerCase();
    const value = m[3]!.trim().toLowerCase();
    tests.push((p) => {
      const have = field(p).filter((v) => v !== undefined && v !== "").map((v) => String(v).toLowerCase());
      if (have.length === 0) return false;
      if (op === "contains") return have.some((v) => v.includes(value));
      if (op === "!=") return have.every((v) => v !== value);
      return have.some((v) => v === value);
    });
  }
  return (p) => tests.every((t) => t(p));
}
