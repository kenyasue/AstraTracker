import {
  player,
  unpack,
  encode,
  cell,
  seq,
  type Cell,
  type DocumentXM,
  wav,
  instrument,
} from "./music";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
export type Song = [string, string, string, string, number];
type Change = {
  pat: number;
  row: number;
  ch: number;
  before: Cell;
  after: Cell;
};
export class Studio {
  p: ReturnType<typeof player>;
  doc?: DocumentXM;
  order = 0;
  row = 0;
  ch = 0;
  ins = 0;
  playing = false;
  loop = false;
  volume = 75;
  dirty = false;
  history: Change[] = [];
  future: Change[] = [];
  mute = new Set<number>();
  context?: AudioContext;
  node?: ScriptProcessorNode;
  gain?: GainNode;
  time = 0;
  constructor(
    public bytes: Uint8Array,
    public song: Song,
    public update: () => void,
  ) {
    let edits: Change[] = [];
    if (bytes[0] === 80 && bytes[1] === 75) {
      const files = unzipSync(bytes, {
        filter: (f) =>
          ["original", "project.json"].includes(f.name) &&
          f.originalSize <= 20000000,
      });
      this.bytes = files["original"];
      const info = JSON.parse(strFromU8(files["project.json"]));
      this.song = info.song;
      edits = info.edits;
    }
    this.p = player(this.bytes);
    if (this.m.format === "xm" && this.bytes[58] === 4)
      this.doc = unpack(this.bytes);
    if (!this.song[1]) this.song[1] = this.m.title || "Untitled";
    for (const edit of edits) {
      this.apply(edit, edit.after);
      this.history.push(edit);
    }
    this.order = Math.max(
      0,
      this.m.xxo.findIndex((v) => v < this.m.pat),
    );
  }
  get m() {
    return this.p.module!;
  }
  get pat() {
    return this.m.xxo[this.order];
  }
  get rows() {
    return this.m.patterns[this.pat]?.rows || 64;
  }
  get duration() {
    return this.m.sequences[0]?.duration || 1;
  }
  get sample() {
    const sid = this.m.instruments[this.ins]?.sub[0]?.sid;
    if (sid == null || !this.m.samples[sid]?.length) return;
    const sample = this.p.getSample(sid);
    return sample.data.subarray(0, sample.length);
  }
  get data() {
    return this.doc
      ? encode(this.doc, this.m)
      : zipSync({
          original: this.bytes,
          "project.json": strToU8(
            JSON.stringify({ song: this.song, edits: this.history }),
          ),
        });
  }
  get(at = this.row, ch = this.ch) {
    return (
      this.doc?.patterns[this.pat]?.[at]?.[ch] ||
      cell(this.p.readEventAt(this.pat, ch, at))
    );
  }
  apply(change: Change, v: Cell) {
    const { pat, row, ch } = change;
    if (this.doc) {
      this.doc.patterns[pat][row][ch] = v;
      this.rebuild();
    } else {
      const t = this.m.patterns[pat].tracks[ch];
      t.event[row] = {
        note: v[0] === 97 ? 129 : v[0] ? v[0] + 12 : 0,
        ins: v[1],
        vol: v[2] ? v[2] - 15 : 0,
        fxt: v[3],
        fxp: v[4],
        f2t: 0,
        f2p: 0,
      };
    }
    this.dirty = true;
  }
  rebuild() {
    const playing = this.playing;
    this.pause();
    this.p = player(this.data);
    this.seek(this.order, this.row);
    if (playing) this.play();
    this.dirty = true;
  }
  change(v: Cell) {
    const edit = {
      pat: this.pat,
      ch: this.ch,
      row: this.row,
      before: this.get(),
      after: v,
    };
    this.apply(edit, v);
    this.history.push(edit);
    this.future = [];
    this.update();
  }
  undo(redo = false) {
    const edit = (redo ? this.future : this.history).pop();
    if (edit) {
      this.apply(edit, redo ? edit.after : edit.before);
      (redo ? this.history : this.future).push(edit);
      this.update();
    }
  }
  seek(o: number, r = 0) {
    if (o < 0 || o >= this.m.len || this.m.xxo[o] >= this.m.pat) return;
    this.order = o;
    this.row = Math.min(this.rows - 1, Math.max(0, r));
    this.p.setPosition(o, this.row);
    const info = this.p.ordInfo[o];
    this.time =
      (info?.time || 0) +
      (this.row * 2500 * (info?.speed || this.m.speed)) /
        (info?.bpm || this.m.bpm);
    this.update();
  }
  audio() {
    const ctx = (this.context ??= new AudioContext({ sampleRate: 44100 }));
    void ctx.resume();
    return ctx;
  }
  play() {
    if (this.playing) return;
    const ctx = this.audio();
    this.node = ctx.createScriptProcessor(2048, 0, 2);
    this.gain = ctx.createGain();
    this.gain.gain.value = this.volume / 100;
    this.node.connect(this.gain);
    this.gain.connect(ctx.destination);
    const out = new Float32Array(4096);
    this.mute.forEach((i) => this.p.setChannelMute(i, true));
    this.node.onaudioprocess = (e) => {
      if (!this.playing) return;
      const n = this.p.playBuffer(out, out.length, this.loop ? 0 : 1);
      if (n < 0) {
        this.stop();
        return;
      }
      for (let ch = 0; ch < 2; ch++) {
        const buf = e.outputBuffer.getChannelData(ch);
        for (let i = 0; i < buf.length; i++) buf[i] = out[i * 2 + ch];
      }
      const state = this.p.playState;
      this.order = state.ord;
      this.row = state.row;
      this.time = state.timeMs;
      this.update();
    };
    this.playing = true;
    this.update();
  }
  pause() {
    this.node?.disconnect();
    this.gain?.disconnect();
    if (this.node) this.node.onaudioprocess = null;
    this.playing = false;
    this.update();
  }
  stop() {
    this.pause();
    this.p.stopPlayer();
    this.p.startPlayer();
    this.seek(0);
  }
  audition(note = 49) {
    const data = this.sample;
    if (!data) return;
    const ctx = this.audio(),
      buf = ctx.createBuffer(1, data.length, 8363),
      src = ctx.createBufferSource(),
      gain = ctx.createGain();
    buf.getChannelData(0).set(data);
    src.buffer = buf;
    src.playbackRate.value = 2 ** ((note - 49) / 12);
    gain.gain.value = this.volume / 150;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    src.stop(ctx.currentTime + 3);
  }
  async replace(file: File) {
    if (!this.doc) return;
    const buffer = await this.audio().decodeAudioData(await file.arrayBuffer());
    if (buffer.duration > 60)
      throw Error("Choose a WAV file up to 60 seconds long.");
    const ctx = new OfflineAudioContext(
      1,
      Math.ceil(buffer.duration * 8363),
      8363,
    );
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start();
    const data = (await ctx.startRendering()).getChannelData(0);
    this.doc.instruments[this.ins] = instrument(file.name, wav(data));
    this.rebuild();
  }
  configure(name: string, orders: number[], rows: number, channels: number) {
    const doc = this.doc!;
    const pat = this.pat;
    if (rows < this.rows || channels < this.m.chn) {
      if (!confirm("Delete rows and channels outside the new range?")) return;
      this.history = [];
      this.future = [];
    }
    if (name !== this.song[1]) {
      doc.header.fill(0, 17, 37);
      doc.header.set(new TextEncoder().encode(name).slice(0, 20), 17);
      this.song[1] = name;
    }
    this.m.xxo = orders;
    this.m.len = orders.length;
    if (doc.header[66] >= orders.length) doc.header[66] = 0;
    this.order = Math.min(this.order, orders.length - 1);
    const pattern = doc.patterns[pat];
    pattern.length = Math.min(pattern.length, rows);
    while (pattern.length < rows) pattern.push([]);
    for (const p of doc.patterns)
      for (const r of p) {
        r.length = Math.min(r.length, channels);
        while (r.length < channels) r.push([0, 0, 0, 0, 0]);
      }
    this.ch = Math.min(this.ch, channels - 1);
    doc.header[68] = channels;
    this.mute.clear();
    this.rebuild();
  }
  sampleSettings(
    volume: number,
    pan: number,
    relative: number,
    loop: number,
    start: number,
    end: number,
    operation: string,
  ) {
    const doc = this.doc!,
      b = doc.instruments[this.ins],
      data = this.sample!;
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const off = view.getUint32(0, true);
    let bytes = b;
    if (operation !== "keep") {
      const samples = data.slice();
      if (operation === "reverse") samples.reverse();
      else {
        const peak = samples.reduce((a, x) => Math.max(a, Math.abs(x)), 0) || 1;
        samples.forEach((v, i) => (samples[i] = v / peak));
      }
      const pcm = instrument("", wav(samples)).subarray(303);
      bytes = new Uint8Array(off + 40 + pcm.length);
      bytes.set(b.subarray(0, off + 40));
      bytes.set(pcm, off + 40);
      bytes[off + 14] = 16;
      new DataView(bytes.buffer).setUint32(off, pcm.length, true);
    }
    const size = bytes[off + 14] & 16 ? 2 : 1;
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    bytes[off + 12] = volume;
    bytes[off + 15] = pan;
    bytes[off + 16] = relative;
    bytes[off + 14] = (bytes[off + 14] & 252) | loop;
    v.setUint32(off + 4, start * size, true);
    v.setUint32(off + 8, (end - start) * size, true);
    doc.instruments[this.ins] = bytes;
    this.rebuild();
  }
  extend(copy: boolean) {
    if (!this.doc || this.m.len >= 256 || this.doc.patterns.length >= 256)
      return;
    this.m.xxo[this.m.len++] = this.doc.patterns.length;
    this.doc.patterns.push(
      copy
        ? structuredClone(this.doc.patterns[this.pat])
        : seq(64).map(() => seq(this.m.chn).map(() => [0, 0, 0, 0, 0])),
    );
    this.rebuild();
    this.seek(this.m.len - 1);
  }
}
