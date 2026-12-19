import http from "node:http";
import https from "node:https";
import { networkInterfaces } from "node:os";
import { readFileSync } from "node:fs";
import next from "next";
import QRCode from "qrcode";
import { mkdirSync } from "node:fs";
const privateIP = (ip) =>
  /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const ip =
  process.env.MOBILE_HOST ||
  Object.values(networkInterfaces())
    .flat()
    .find((a) => a.family === "IPv4" && privateIP(a.address))?.address;
if (!ip || (!privateIP(ip) && ip !== "127.0.0.1"))
  throw Error("Set MOBILE_HOST to a local IPv4 address.");
const port = Number(process.env.MOBILE_PORT || 3100);
const tls = process.env.MOBILE_CERT && process.env.MOBILE_KEY;
const app = next({ dev: false, hostname: ip, port });
await app.prepare();
const handler = app.getRequestHandler();
function serve(req, res) {
  const path = req.url.split("?")[0];
  if (path === "/favicon.ico") {
    res.writeHead(302, { Location: "/icon.svg" });
    res.end();
    return;
  }
  if (path.startsWith("/.well-known/")) {
    res.writeHead(404);
    res.end();
    return;
  }
  if (
    !["GET", "HEAD"].includes(req.method) ||
    !(
      path === "/" ||
      path === "/api/music" ||
      path.startsWith("/_next/static/") ||
      /^\/(manifest\.webmanifest|sw\.js|catalog\.json|listen-worker\.js|icon\.svg|astra-\d+\.png)$/.test(
        path,
      )
    )
  ) {
    console.warn("Unavailable on mobile server:", req.method, path);
    res.writeHead(403);
    res.end();
    return;
  }
  handler(req, res);
}
const server = tls
  ? https.createServer(
      {
        key: readFileSync(process.env.MOBILE_KEY),
        cert: readFileSync(process.env.MOBILE_CERT),
      },
      serve,
    )
  : http.createServer(serve);
server.listen(port, ip, async () => {
  const url = (tls ? "https" : "http") + "://" + ip + ":" + port + "/";
  console.log("AstraTracker mobile: " + url);
  if (privateIP(ip)) {
    mkdirSync(".cache", { recursive: true });
    await QRCode.toFile(".cache/mobile-qr.png", url, { width: 240, margin: 3 });
  }
});
