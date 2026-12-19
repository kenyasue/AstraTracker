import { useState } from "react";
import { Studio } from "../lib/studio";
import { seq } from "../lib/music";
import { Check } from "lucide-react";
type Props = { s: Studio; close: () => void };
export function Arrangement({ s, close }: Props) {
  const [orders, order] = useState(
    s.m.xxo
      .slice(0, s.m.len)
      .map((n) => n.toString(16).toUpperCase().padStart(2, "0"))
      .join(" "),
  );
  const ids = orders.trim().split(/\s+/);
  const valid =
    ids.length <= 256 &&
    ids.every(
      (n) =>
        /^[\da-f]{1,2}$/i.test(n) && parseInt(n, 16) < s.doc.patterns.length,
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        s.configure(
          String(f.get("name")),
          ids.map((x) => parseInt(x, 16)),
          Number(f.get("rows")),
          Number(f.get("channels")),
        );
        close();
      }}
    >
      <label>
        Song title
        <input
          name="name"
          required
          maxLength={Math.max(20, s.song[1].length)}
          defaultValue={s.song[1]}
        />
      </label>
      <label>
        Channels
        <input
          required
          name="channels"
          type="number"
          defaultValue={s.m.chn}
          min={1}
          max={32}
        />
      </label>
      <label>
        Pattern rows
        <input
          required
          name="rows"
          type="number"
          defaultValue={s.rows}
          min={1}
          max={256}
        />
      </label>
      <p>Order list (space-separated hex values)</p>
      <textarea value={orders} onChange={(e) => order(e.target.value)} />
      {!valid && (
        <p>
          Enter up to 256 pattern numbers from 00 to{" "}
          {(s.doc.patterns.length - 1).toString(16).toUpperCase()}.
        </p>
      )}
      <button disabled={!valid} className="ai">
        <Check />
        Apply
      </button>
    </form>
  );
}
export function SampleSettings({ s, close }: Props) {
  const b = s.doc.instruments[s.ins],
    v = new DataView(b.buffer, b.byteOffset, b.byteLength),
    off = v.getUint32(0, true);
  const len = s.sample.length,
    scale = b[off + 14] & 16 ? 2 : 1,
    begin = v.getUint32(off + 4, true) / scale;
  const [start, from] = useState(Math.min(len - 1, begin)),
    [end, to] = useState(
      Math.min(len, begin + v.getUint32(off + 8, true) / scale) || len,
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        s.sampleSettings(
          Number(f.get("vol")),
          Number(f.get("pan")),
          Number(f.get("rel")),
          Number(f.get("loop")),
          start,
          end,
          String(f.get("op")),
        );
        close();
      }}
    >
      <label>
        Volume
        <input
          required
          name="vol"
          type="number"
          defaultValue={b[off + 12]}
          min={0}
          max={64}
        />
      </label>
      <label>
        Pan
        <input
          required
          name="pan"
          type="number"
          defaultValue={b[off + 15]}
          min={0}
          max={255}
        />
      </label>
      <label>
        Transpose (semitones)
        <input
          required
          name="rel"
          type="number"
          defaultValue={v.getInt8(off + 16)}
          min={-96}
          max={96}
        />
      </label>
      <label>
        Loop
        <select name="loop" defaultValue={b[off + 14] & 3}>
          {["Off", "Forward", "Ping-pong"].map((k, i) => (
            <option key={i} value={i}>
              {k}
            </option>
          ))}
        </select>
      </label>
      <label>
        Loop start
        <input
          required
          type="number"
          value={start}
          onChange={(e) => from(+e.target.value)}
          min={0}
          max={len - 1}
        />
      </label>
      <label>
        Loop end
        <input
          required
          type="number"
          value={end}
          onChange={(e) => to(+e.target.value)}
          min={start + 1}
          max={len}
        />
      </label>
      <label>
        Processing
        <select name="op">
          <option value="keep">No change</option>
          <option value="reverse">Reverse</option>
          <option value="normalize">Normalize</option>
        </select>
      </label>
      <button className="ai">
        <Check />
        Apply
      </button>
    </form>
  );
}
