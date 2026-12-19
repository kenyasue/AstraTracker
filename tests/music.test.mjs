import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { create, player, encode, unpack, render, wav } from "../lib/music.ts";

test("FM instruments and pattern changes survive XM serialization", () => {
  const bytes = create(),
    doc = unpack(bytes),
    m = player(bytes).module;
  assert.equal(m.ins, 8);
  assert.equal(m.chn, 8);
  doc.patterns[0][0][0] = [49, 1, 0x50, 15, 125];
  const edited = encode(doc, m),
    p = player(edited);
  assert.deepEqual(unpack(edited), doc);
  assert.equal(p.readEventAt(0, 0, 0).note, 61);
  const pcm = new Float32Array(8192);
  p.playBuffer(pcm, pcm.length);
  assert.ok(pcm.some((v) => Math.abs(v) > 0.001));
});
test("8-bar Codex example renders stereo WAV with correct duration", async () => {
  const p = player(new Uint8Array(readFileSync("examples/Neon-Run.xm")));
  assert.equal(p.module.title, "Neon Run");
  const file = await render(p),
    v = new DataView(file.buffer);
  assert.equal(v.getUint16(22, true), 2);
  assert.equal(v.getUint32(24, true), 44100);
  assert.equal(v.getUint32(40, true), file.length - 44);
  assert.ok(Math.abs((file.length - 44) / 176400 - 15) < 0.1);
});
test("FM sample WAV has signed 16-bit mono PCM", () => {
  const b = wav(Float32Array.of(0, 1, -1));
  assert.equal(new DataView(b.buffer).getInt16(48, true), -32767);
  assert.equal(new DataView(b.buffer).getUint32(24, true), 8363);
});
test("Hornet index contains the startup track and unique archive paths", () => {
  const rows = JSON.parse(readFileSync("public/catalog.json"));
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
  assert.ok(
    rows.some(
      ([path, title, artist]) =>
        path === "1996/e/elw-swee.zip" &&
        title === "Sweet Dreams" &&
        artist === "Elwood",
    ),
  );
});
test("Hornet Top 100 links to catalog entries and includes both requested artists", () => {
  const data = JSON.parse(readFileSync("lib/downloads.json"));
  const catalog = new Map(
    JSON.parse(readFileSync("public/catalog.json")).map((row) => [row[0], row]),
  );
  const paths = Object.keys(data).sort(
    (a, b) => data[b].downloads - data[a].downloads,
  );
  for (const path of paths) {
    assert.ok(catalog.has(path));
    assert.ok(data[path].downloads > 0 && data[path].id > 0);
  }
  const top = paths.slice(0, 100).map((path) => catalog.get(path)[2]);
  assert.equal(top.length, 100);
  assert.ok(top.includes("Elwood") && top.includes("Lizardking"));
});
