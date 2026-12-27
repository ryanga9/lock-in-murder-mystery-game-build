// Test helper: a minimal stand-in for the Upstash Redis REST API in front of a
// real local redis-server, so the production store adapter (including its Lua
// compare-and-set script) can be exercised without cloud credentials.
//   redis-server --port 6390 &   node e2e/upstash-shim.mjs
//   KV_REST_API_URL=http://localhost:8079 KV_REST_API_TOKEN=local npx next start
import http from "node:http";
import net from "node:net";

const REDIS_PORT = Number(process.env.REDIS_PORT ?? 6390);
const PORT = Number(process.env.SHIM_PORT ?? 8079);

function encode(args) {
  let out = `*${args.length}\r\n`;
  for (const a of args) {
    const b = Buffer.from(String(a));
    out += `$${b.length}\r\n${b.toString("binary")}\r\n`;
  }
  return Buffer.from(out, "binary");
}

function parse(buf, pos = 0) {
  const end = buf.indexOf("\r\n", pos);
  if (end < 0) return null;
  const type = String.fromCharCode(buf[pos]);
  const line = buf.toString("utf8", pos + 1, end);
  const next = end + 2;
  if (type === "+") return { value: line, next };
  if (type === "-") return { error: line, next };
  if (type === ":") return { value: Number(line), next };
  if (type === "$") {
    const len = Number(line);
    if (len < 0) return { value: null, next };
    if (buf.length < next + len + 2) return null;
    return { value: buf.toString("utf8", next, next + len), next: next + len + 2 };
  }
  if (type === "*") {
    const items = [];
    let p = next;
    for (let i = 0; i < Number(line); i++) {
      const r = parse(buf, p);
      if (!r) return null;
      items.push(r.value);
      p = r.next;
    }
    return { value: items, next: p };
  }
  throw new Error("bad RESP");
}

function command(args) {
  return new Promise((resolve, reject) => {
    const sock = net.connect(REDIS_PORT, "127.0.0.1");
    let buf = Buffer.alloc(0);
    sock.on("error", reject);
    sock.on("data", (d) => {
      buf = Buffer.concat([buf, d]);
      const r = parse(buf);
      if (r) {
        sock.end();
        resolve(r);
      }
    });
    sock.write(encode(args));
  });
}

const b64 = (v) =>
  typeof v === "string" ? Buffer.from(v).toString("base64") : Array.isArray(v) ? v.map(b64) : v;

http
  .createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const base64 = req.headers["upstash-encoding"] === "base64";
    const run = async (args) => {
      const r = await command(args);
      if (r.error) return { error: r.error };
      return { result: base64 ? b64(r.value === "OK" ? "OK" : r.value) : r.value };
    };
    try {
      const payload = JSON.parse(body);
      const out = req.url.startsWith("/pipeline") ? await Promise.all(payload.map(run)) : await run(payload);
      // Upstash leaves simple "OK" replies unencoded.
      const fix = (o) => (o.result === b64("OK") && base64 ? { result: "OK" } : o);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(Array.isArray(out) ? out.map(fix) : fix(out)));
    } catch (e) {
      res.writeHead(500).end(JSON.stringify({ error: String(e) }));
    }
  })
  .listen(PORT, () => console.log(`upstash shim on :${PORT} -> redis :${REDIS_PORT}`));
