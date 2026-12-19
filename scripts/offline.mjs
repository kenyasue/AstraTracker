import { readFile, writeFile, readdir } from "node:fs/promises";
const build = (await readFile(".next/BUILD_ID", "utf8")).trim();
const assets = (await readdir(".next/static", { recursive: true }))
  .filter((x) => /\.(js|css|woff2)$/.test(x))
  .map((x) => "/_next/static/" + x.replaceAll("\\", "/"));
const urls = [
  "/",
  "/manifest.webmanifest",
  "/catalog.json",
  "/icon.svg",
  "/astra-180.png",
  "/astra-192.png",
  "/astra-512.png",
  "/listen-worker.js",
  ...assets,
];
await writeFile(
  "public/sw.js",
  "const version=" +
    JSON.stringify("astra-shell-" + build) +
    ", urls=" +
    JSON.stringify(urls) +
    ";\n" +
    (await readFile("scripts/service-worker.js", "utf8")),
);
