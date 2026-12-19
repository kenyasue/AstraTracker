import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
const logo = await readFile("app/icon.svg", "utf8");
const artwork = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#141925"/>' +
    logo.replace("<svg ", '<svg x="76" y="76" width="360" height="360" ') +
    "</svg>",
);
for (const size of [180, 192, 512])
  await sharp(artwork)
    .resize(size)
    .png()
    .toFile("public/astra-" + size + ".png");
await build({
  entryPoints: ["lib/listen-worker.ts"],
  bundle: true,
  minify: true,
  platform: "browser",
  outfile: "public/listen-worker.js",
});
