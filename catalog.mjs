import fs from "node:fs/promises";
const base = "https://www.hornet.org/music/songs/";
let queue = [],
  songs = [];
for (let year = 1991; year <= 1998; year++) {
  const html = await (await fetch(base + year + "/")).text();
  const dirs = [...html.matchAll(/href="([a-z0-9-]+\/)"/gi)].map((x) => x[1]);
  for (const dir of dirs.length ? dirs : [""]) queue.push(year + "/" + dir);
}
await Promise.all(
  [1, 2, 3].map(async () => {
    while (queue.length) {
      const path = queue.shift();
      try {
        const res = await fetch(base + path + "00_index.txt", {
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) continue;
        for (const line of (await res.text())
          .replace(/\r?\n\s+\|\s*/g, " ")
          .split(/\r?\n/)) {
          const m = line.match(
            /^([\w.-]+\.zip)\s+\d+\s+([*+]*)\s*(.*?) by (.*?)\s*(?: - .*?)?\s*:\s*\((XM|IT|MOD|S3M)\)/i,
          );
          if (m) songs.push([path + m[1], m[3], m[4], m[5], m[2].length]);
        }
      } catch {
        console.log(path);
      }
    }
  }),
);
console.log(songs.length);
if (songs.length > 100)
  await fs.writeFile(
    "public/catalog.json",
    JSON.stringify([...new Map(songs.sort().map((s) => [s[0], s])).values()]),
  );
