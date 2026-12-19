import { CorePlayer, type ModuleData, type Event } from "@modplayjs/core";
import { plugin as xm } from "@modplayjs/fmt-xm";
import { plugin as mod } from "@modplayjs/fmt-mod";
import { plugin as it } from "@modplayjs/fmt-it";
import { plugin as s3m } from "@modplayjs/fmt-s3m";
import { createSoftMixerPlugin } from "@modplayjs/dsp-softmixer";
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export function player(bytes: Uint8Array) {
  const p = new CorePlayer();
  for (const f of [xm, mod, it, s3m]) p.registries.registerFormat(f);
  p.registries.registerDsp(createSoftMixerPlugin());
  p.loadModule(bytes);
  p.setDsp("softmixer");
  p.setSampleRate(44100);
  p.startPlayer();
  return p;
}
function str(b: Uint8Array, i: number, s: string, n: number) {
  for (let j = 0; j < n; j++) b[i + j] = s.charCodeAt(j) || 0;
}
function word(b: Uint8Array, i: number, v: number) {
  b[i] = v;
  b[i + 1] = v >> 8;
}
function long(b: Uint8Array, i: number, v: number) {
  word(b, i, v);
  word(b, i + 2, v >> 16);
}
function join(parts: Uint8Array[]) {
  const b = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let pos = 0;
  for (const part of parts) {
    b.set(part, pos);
    pos += part.length;
  }
  return b;
}
export function wav(data: Float32Array, rate = 8363, ch = 1) {
  const b = new Uint8Array(44 + data.length * 2);
  str(b, 0, "RIFF", 4);
  long(b, 4, b.length - 8);
  str(b, 8, "WAVEfmt ", 8);
  long(b, 16, 16);
  word(b, 20, 1);
  word(b, 22, ch);
  long(b, 24, rate);
  long(b, 28, rate * ch * 2);
  word(b, 32, ch * 2);
  word(b, 34, 16);
  str(b, 36, "data", 4);
  long(b, 40, b.length - 44);
  data.forEach((v, i) =>
    word(
      b,
      44 + i * 2,
      Math.max(-32768, Math.min(32767, Math.round(v * 32767))),
    ),
  );
  return b;
}
export function instrument(name: string, wave: Uint8Array) {
  const b = new Uint8Array(303 + wave.length - 44);
  long(b, 0, 263);
  str(b, 4, name, 22);
  word(b, 27, 1);
  long(b, 29, 40);
  long(b, 263, wave.length - 44);
  b[275] = 56;
  b[277] = 16;
  b[278] = 128;
  str(b, 281, name, 22);
  const pcm = new DataView(wave.buffer, wave.byteOffset + 44);
  let last = 0;
  for (let i = 0; i < pcm.byteLength; i += 2) {
    const v = pcm.getInt16(i, true);
    word(b, 303 + i, v - last);
    last = v;
  }
  return b;
}
function fm(i: number) {
  const data = new Float32Array(
    Math.floor(8363 * [1.5, 1.3, 2, 0.56, 0.4, 0.19, 2, 1][i]),
  );
  const phase = (2 * Math.PI) / 8363;
  for (let n = 0; n < data.length; n++) {
    const t = n / 8363,
      x =
        phase * n * [261.63, 130.81, 261.63, 52, 180, 1670, 261.63, 523.26][i];
    const mod = [2, 1, 3.01, 2, 6.7, 1.414, 1.002, 4][i],
      depth = [2, 3, 3, 1, 19, 10, 0.5, 5][i];
    const env =
      Math.exp(-t * [4, 5, 3, 9, 15, 32, 1.6, 6][i]) *
      Math.min(1, t * (i === 6 ? 8 : 500), (data.length - n) / 300);
    data[n] =
      0.8 *
      env *
      Math.sin(
        x +
          (i === 3 ? 14 * (1 - Math.exp(-45 * t)) : 0) +
          depth *
            Math.exp(-t * 4) *
            Math.sin(
              x * mod + (i === 4 || i === 5 ? 5 * Math.sin(x * 3.13) : 0),
            ),
      );
  }
  return wav(data);
}
export type Plan = {
  title: string;
  roots: number[];
  lead: number[];
  bass: number[];
  kick: number[];
  snare: number[];
  hat: number[];
};
export type Cell = number[];
export type Pattern = Cell[][];
function pack(rows: Pattern) {
  const data: number[] = [];
  for (const row of rows)
    for (const e of row) {
      const mask = e.reduce((v, n, i) => (n ? v | (1 << i) : v), 0);
      data.push(128 | mask, ...e.filter(Boolean));
    }
  if (data.length > 65535) throw Error("This pattern is too large to save.");
  const h = new Uint8Array(9);
  h[0] = 9;
  word(h, 5, rows.length);
  word(h, 7, data.length);
  return join([h, new Uint8Array(data)]);
}
export function create(plan?: Plan, bpm = 125, key = 0) {
  const h = new Uint8Array(336);
  str(h, 0, "Extended Module: ", 17);
  str(h, 17, plan?.title || "Untitled", 20);
  h[37] = 26;
  str(h, 38, "AstraTracker", 20);
  word(h, 58, 260);
  long(h, 60, 276);
  const count = plan ? 2 : 1;
  word(h, 64, count);
  word(h, 68, 8);
  word(h, 70, count);
  word(h, 72, 8);
  word(h, 74, 1);
  word(h, 76, 6);
  word(h, 78, bpm);
  h[81] = 1;
  const patterns = seq(count).map((p) =>
    pack(
      seq(64).map((r) => {
        const row = seq(8).map(() => [0, 0, 0, 0, 0]);
        if (plan) {
          const bar = p * 4 + (r >> 4),
            s = r % 16,
            root = 37 + key + plan.roots[bar],
            lead = plan.lead[bar * 8 + (s >> 1)];
          const hit = (c: number, n: number, i: number, v: number) =>
            (row[c] = [n, i, v + 16, 0, 0]);
          if (!(s % 2) && lead) hit(0, 48 + key + lead, 1, 49);
          if (plan.bass[s]) hit(1, root + plan.bass[s] - 1, 2, 52);
          if (!s) {
            hit(2, root + 12, 7, 23);
            hit(3, root + 19, 7, 20);
          }
          if (plan.kick[s]) hit(4, 49, 4, 64);
          if (plan.snare[s]) hit(5, 49, 5, 43);
          if (plan.hat[s]) hit(6, 49, 6, 25);
          if (s % 4 === 2) hit(7, root + 24 + (s === 6 ? 7 : 0), 3, 18);
        }
        return row;
      }),
    ),
  );
  return join([
    h,
    ...patterns,
    ...[
      "FM Crystal",
      "FM Bass",
      "FM Bell",
      "FM Kick",
      "FM Snare",
      "FM Hat",
      "FM Pad",
      "FM Pluck",
    ].map((name, i) => instrument(name, fm(i))),
  ]);
}
// Keep original XM volume commands, envelopes and multi-sample blocks verbatim.
export function unpack(bytes: Uint8Array) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u = (i: number) => v.getUint16(i, true),
    d = (i: number) => v.getUint32(i, true);
  if (u(58) !== 260) throw Error("Only XM 1.04 files support this edit.");
  let pos = 60 + d(60);
  const header = bytes.slice(0, pos);
  const patterns = seq(u(70)).map(() => {
    const rows = u(pos + 5),
      size = u(pos + 7);
    pos += d(pos);
    const end = pos + size;
    const pat = seq(rows).map(() =>
      seq(u(68)).map(() => {
        if (!size) return [0, 0, 0, 0, 0];
        const mask = bytes[pos] & 128 ? bytes[pos++] : 31;
        return seq(5).map((i) => (mask & (1 << i) ? bytes[pos++] : 0));
      }),
    );
    if (pos !== end) throw Error("XM pattern");
    return pat;
  });
  const instruments = seq(u(72)).map(() => {
    const start = pos,
      n = u(pos + 27),
      sh = n ? d(pos + 29) : 0;
    pos += d(pos);
    let length = 0;
    for (let i = 0; i < n; i++) length += d(pos + i * sh);
    pos += n * sh + length;
    return bytes.slice(start, pos);
  });
  return { header, patterns, instruments };
}
export type DocumentXM = ReturnType<typeof unpack>;
export function encode(doc: DocumentXM, m: ModuleData) {
  const h = doc.header.slice();
  word(h, 64, m.len);
  word(h, 70, doc.patterns.length);
  word(h, 72, doc.instruments.length);
  word(h, 76, m.speed);
  word(h, 78, m.bpm);
  h.set(m.xxo.slice(0, m.len), 80);
  return join([h, ...doc.patterns.map(pack), ...doc.instruments]);
}
export function cell(e: Event) {
  return [
    e.note === 129 ? 97 : e.note ? e.note - 12 : 0,
    e.ins,
    e.vol ? e.vol + 15 : 0,
    e.fxt,
    e.fxp,
  ];
}
export function save(data: Uint8Array, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([new Uint8Array(data)]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export async function render(p: CorePlayer) {
  const parts: Uint8Array[] = [];
  for (let i = 0; i < 6500; i++) {
    const out = new Float32Array(8192);
    if (p.playBuffer(out, out.length, 1) < 0) break;
    parts.push(wav(out, 44100, 2).subarray(44));
    if (i % 100 === 0) await new Promise((r) => setTimeout(r, 0));
    if (i === 6499) throw Error("WAV export is limited to 10 minutes.");
  }
  const b = join([wav(new Float32Array(), 44100, 2), ...parts]);
  long(b, 4, b.length - 8);
  long(b, 40, b.length - 44);
  return b;
}
