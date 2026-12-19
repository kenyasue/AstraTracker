import { player, wav } from "./music";
self.onmessage = ({ data }) => {
  try {
    const p = player(data.bytes);
    for (const i of data.mute) p.setChannelMute(i, true);
    const chunks: BlobPart[] = [];
    const buf = new Float32Array(16384);
    let size = 0;
    while (p.playBuffer(buf, buf.length, 1) >= 0) {
      const pcm = wav(buf, 44100, 2).subarray(44);
      chunks.push(pcm);
      size += pcm.length;
      if (size > 64 * 1024 * 1024)
        throw Error("Use live playback for long tracks");
    }
    const header = wav(new Float32Array(), 44100, 2),
      view = new DataView(header.buffer);
    view.setUint32(4, size + 36, true);
    view.setUint32(40, size, true);
    self.postMessage(new Blob([header, ...chunks], { type: "audio/wav" }));
  } catch {
    self.postMessage(null);
  }
};
