"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useReducer,
  useMemo,
} from "react";
import {
  Smartphone,
  Headphones,
  FilePlus2,
  FolderOpen,
  Save,
  Download,
  Sparkles,
  SkipBack,
  SkipForward,
  Play,
  Square,
  Pause,
  Repeat2,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Plus,
  Copy,
  Undo2,
  Redo2,
  KeyboardMusic,
  AudioWaveform,
  Globe,
  ArrowUpRight,
  X,
  Grid2x2,
  Settings2,
  Pencil,
  Keyboard,
  LoaderCircle,
  Check,
} from "lucide-react";
import { Listen } from "./listen";
import { songBytes } from "../lib/offline";
import { Studio, type Song } from "../lib/studio";
import { seq, create, wav, render, save } from "../lib/music";
import { Arrangement, SampleSettings } from "./settings";
import { Cover, Wave } from "./art";

import { Archive, Artist, Chart } from "./archive";
const startup: Song = [
  "1996/e/elw-swee.zip",
  "Sweet Dreams",
  "Elwood",
  "XM",
  5,
];
const hex = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();
const num = (n: number) => String(n).padStart(2, "0");
const time = (ms: number) =>
  num(Math.floor(ms / 60000)) + ":" + num(Math.floor(ms / 1000) % 60);
const notes = [
  "C-",
  "C#",
  "D-",
  "D#",
  "E-",
  "F-",
  "F#",
  "G-",
  "G#",
  "A-",
  "A#",
  "B-",
];
const pitch = (n: number) =>
  n === 97 ? "OFF" : n ? notes[(n - 1) % 12] + Math.floor((n - 1) / 12) : "···";
const colors = [
  "#54e1c4",
  "#ac92ff",
  "#64baff",
  "#f8ae73",
  "#ec82bc",
  "#6bdddf",
  "#efcf6a",
  "#8e9bff",
];
function Step({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="step">
      <div>
        <small>{label}</small>
        <b>{num(value)}</b>
      </div>
      <div>
        <button
          disabled={disabled}
          aria-label={label + " +"}
          onClick={() => onChange(value + 1)}
        >
          <ChevronUp />
        </button>
        <button
          disabled={disabled}
          aria-label={label + " -"}
          onClick={() => onChange(value - 1)}
        >
          <ChevronDown />
        </button>
      </div>
    </div>
  );
}
function Grid({ s, edit }: { s: Studio; edit: () => void }) {
  const grid = useRef<HTMLDivElement>(null);
  const row = s.row,
    pat = s.pat,
    ch = s.ch;
  useEffect(() => {
    const box = grid.current!,
      el = box.querySelector(".current") as HTMLElement;
    if (!el) return;
    if (row === 0) box.scrollTop = 0;
    else if (
      el.offsetTop - box.scrollTop > box.clientHeight - 45 ||
      el.offsetTop - box.scrollTop < 35
    )
      box.scrollTop = el.offsetTop - box.clientHeight * 0.42;
    const cur = box.querySelector(".selected") as HTMLElement;
    if (
      cur &&
      cur.offsetLeft + cur.offsetWidth > box.scrollLeft + box.clientWidth
    )
      box.scrollLeft = cur.offsetLeft + cur.offsetWidth - box.clientWidth;
    else if (cur && cur.offsetLeft < box.scrollLeft + 46)
      box.scrollLeft = cur.offsetLeft - 46;
  }, [row, ch, pat]);
  const table = useMemo(
    () =>
      seq(s.rows).map((r) =>
        seq(s.m.chn).map((c) => {
          const [n, i, v, f, a] = s.get(r, c);
          return (
            <div
              key={c}
              className={
                "cell " +
                (c === ch ? "focus" : "") +
                (s.mute.has(c) ? " muted" : "")
              }
              onClick={() => {
                s.ch = c;
                s.seek(s.order, r);
              }}
              onDoubleClick={edit}
            >
              <span className={n ? "note" : ""}>{pitch(n)}</span>
              <span className={i ? "ins" : ""}>{i ? hex(i) : "··"}</span>
              <span className={v ? "vol" : ""}>{v ? hex(v) : "··"}</span>
              <span className={f || a ? "fx" : ""}>
                {f || a ? f.toString(36).toUpperCase() + hex(a) : "···"}
              </span>
            </div>
          );
        }),
      ),
    [s, pat, ch, s.p, s.history.length, [...s.mute].join()],
  );
  return (
    <div
      ref={grid}
      className="grid"
      style={{ "--channels": s.m.chn } as React.CSSProperties}
    >
      <div className="track headings">
        <b>#</b>
        {seq(s.m.chn).map((c) => (
          <button
            key={c}
            className={c === ch ? "selected" : ""}
            title="Toggle mute"
            onClick={() => {
              if (s.mute.has(c)) s.mute.delete(c);
              else s.mute.add(c);
              s.p.setChannelMute(c, s.mute.has(c));
              s.update();
            }}
          >
            <i style={{ background: s.mute.has(c) ? "#555" : colors[c % 8] }} />
            CH {num(c + 1)}
            {s.mute.has(c) ? <VolumeX /> : <Volume2 />}
          </button>
        ))}
      </div>
      {table.map((cells, r) => (
        <div
          className={
            "track " + (r === row ? "current" : r % 4 === 0 ? "beat" : "")
          }
          key={r}
        >
          <b>{hex(r)}</b>
          {cells}
        </div>
      ))}
    </div>
  );
}
function ProjectLinks() {
  return (
    <div className="projectLinks">
      <a
        href="https://github.com/kenyasue/AstraTracker"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub <ArrowUpRight aria-hidden="true" />
      </a>
      <a href="https://yasue.org/" target="_blank" rel="noopener noreferrer">
        yasue.org <ArrowUpRight aria-hidden="true" />
      </a>
    </div>
  );
}

export default function Page() {
  const [, refresh] = useReducer((x) => x + 1, 0);
  const [s, set] = useState<Studio>(),
    [modal, show] = useState(""),
    [busy, wait] = useState(""),
    [error, fail] = useState("");
  const [oct, octave] = useState(4),
    [step, advance] = useState(1),
    [edit, toggle] = useState(false),
    [tab, switchTab] = useState(false);
  const [songs, list] = useState<Song[]>([]),
    [initialArtist, setArtist] = useState("");
  const browse = useCallback((artist = "") => {
    setArtist(artist);
    open("Hornet Archive");
  }, []);
  const [style, genre] = useState("Synthwave"),
    [tempo, bpm] = useState(128),
    [key, tonic] = useState(9);
  const [values, valuesSet] = useState<number[]>([]);
  const file = useRef<HTMLInputElement>(null),
    sample = useRef<HTMLInputElement>(null),
    orders = useRef<HTMLDivElement>(null),
    live = useRef<Studio>(undefined);
  const [listen, mode] = useState(false);
  const [install, promptInstall] = useState<
    Event & { prompt: () => Promise<void> }
  >();
  const [standalone, installed] = useState(false);
  const [local, localServer] = useState(false);
  useEffect(() => {
    const phone = matchMedia("(max-width: 900px), (pointer:coarse)");
    mode(phone.matches);
    localServer(
      ["127.0.0.1", "localhost"].includes(location.hostname) &&
        location.protocol === "http:",
    );
    const onInstall = (e: Event) => {
      e.preventDefault();
      promptInstall(e as Event & { prompt: () => Promise<void> });
    };
    const done = () => {
      installed(true);
      promptInstall(undefined);
    };
    if (matchMedia("(display-mode: standalone)").matches) done();
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", done);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() =>
          fail("Offline setup failed. Reload while online to retry."),
        );
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  const m = s?.m;
  const open = (name: string) => {
    fail("");
    show(name);
  };
  const confirmLoss = () =>
    !live.current?.dirty ||
    confirm("Discard unsaved changes and open this song?");
  async function run(label: string, fn: () => Promise<void>) {
    wait(label);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(
        e instanceof Error
          ? e.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      wait("");
    }
  }
  function load(data: Uint8Array, song: Song, play = false) {
    const next = new Studio(data, song, refresh);
    live.current?.pause();
    next.context = live.current?.context;
    next.volume = live.current?.volume ?? 75;
    live.current = next;
    set(next);
    open("");
    toggle(false);
    switchTab(false);
    if (play) next.play();
  }
  const archive = useCallback((song: Song, play = true) => {
    if (!confirmLoss()) return;
    if (play) live.current?.audio();
    run("Loading song…", async () => {
      load(await songBytes(song[0]), song, play);
    });
  }, []);
  useEffect(() => {
    archive([...startup], false);
    fetch("/catalog.json")
      .then((r) => r.json())
      .then(list)
      .catch(() => fail("Could not load the Hornet catalog."));
    const guard = (e: BeforeUnloadEvent) => {
      if (live.current?.dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", guard);
    return () => {
      live.current?.pause();
      window.removeEventListener("beforeunload", guard);
    };
  }, []);
  useEffect(() => {
    const el = orders.current?.querySelector(".active") as HTMLElement;
    if (el)
      orders.current!.scrollLeft = Math.max(
        0,
        el.offsetLeft - orders.current!.clientWidth / 2,
      );
  }, [s, s?.order]);
  function download() {
    if (!s) return;
    save(s.data, s.song[1] + (s.doc ? ".xm" : ".astra"));
    s.dirty = false;
    refresh();
  }
  function cellEdit() {
    const a = live.current!;
    a.pause();
    valuesSet([...a.get()]);
    open("Edit Cell");
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (modal) open("");
        else s?.stop();
        return;
      }
      if (
        !s ||
        listen ||
        busy ||
        modal ||
        ["INPUT", "SELECT"].includes((e.target as HTMLElement).tagName)
      )
        return;
      const k = e.key.toLowerCase(),
        ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && k === "s") download();
      else if (ctrl && (k === "z" || k === "y"))
        s.undo(k === "y" || e.shiftKey);
      else if (k === " ") s.playing ? s.pause() : s.play();
      else if (k === "enter") cellEdit();
      else if (k === "arrowup" || k === "arrowdown")
        s.seek(s.order, s.row + (k === "arrowup" ? -1 : 1));
      else if (k === "arrowleft" || k === "arrowright") {
        s.ch = Math.max(
          0,
          Math.min(m.chn - 1, s.ch + (k === "arrowleft" ? -1 : 1)),
        );
        refresh();
      } else if (!ctrl && !e.repeat) {
        const a = "zsxdcvgbhnjm".indexOf(k),
          b = "q2w3er5t6y7u".indexOf(k),
          n = a >= 0 ? oct * 12 + a + 1 : b >= 0 ? (oct + 1) * 12 + b + 1 : 0;
        if (n && n <= 96) s.audition(n);
        if (
          edit &&
          ((n && n <= 96) || k === "delete" || k === "backspace" || k === "1")
        ) {
          s.change(
            n
              ? [n, s.ins + 1, ...s.get().slice(2)]
              : [k === "1" ? 97 : 0, 0, 0, 0, 0],
          );
          s.seek(s.order, (s.row + step) % s.rows);
        } else return;
      } else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  const title = s?.song[1] || "Sweet Dreams";
  const sampleData = s?.sample;
  const timing = (name: "bpm" | "speed", v: number) => {
    if (v < (name === "bpm" ? 32 : 1) || v > (name === "bpm" ? 255 : 31))
      return;
    m[name] = v;
    if (s.doc)
      for (const track of s.doc.patterns[m.xxo[0]][0])
        if (track[3] === 15 && track[4] >= 32 === (name === "bpm"))
          track[4] = v;
    s.rebuild();
    if (name === "speed") s.p.setSpeed(v);
    else s.p.setTempo(v);
  };
  return (
    <main className={listen ? "listening" : ""}>
      <header>
        <div className="brand">
          <svg width="37" height="36" viewBox="0 0 40 38">
            <path fill="#66eed9" d="M1 34 19 3h4L11 29l13-6-3 6Z" />
            <path fill="#a38aff" d="m23 9 16 25-11-3-7-15Z" />
            <path
              fill="#e1fff7"
              d="m32 0 1.8 5L39 7l-5.2 1.5L32 14l-2-5.5L25 7l5-2Z"
            />
          </svg>
          Astra<span>Tracker</span>
        </div>
        <div className="mobileActions">
          {!standalone && (
            <button
              aria-label="Install app"
              onClick={() => open("Install AstraTracker")}
            >
              <Smartphone />
            </button>
          )}
          <button
            className="viewSwitch"
            onClick={() => {
              s?.pause();
              mode(!listen);
            }}
          >
            {listen ? <Grid2x2 /> : <Headphones />}
            {listen ? "Studio" : "Listen"}
          </button>
        </div>
        <nav>
          <button
            title="New"
            onClick={() => {
              if (confirmLoss())
                load(create(), ["", "Untitled", "AstraTracker", "XM", 0]);
            }}
          >
            <FilePlus2 />
            <span>New</span>
          </button>
          <button title="Open" onClick={() => file.current.click()}>
            <FolderOpen />
            <span>Open</span>
          </button>
          <button title="Save" onClick={download}>
            <Save />
            <span>Save{s?.dirty ? " *" : ""}</span>
          </button>
          <button title="Export" onClick={() => open("Export")}>
            <Download />
            <span>Export</span>
          </button>
        </nav>
        <button
          className="help"
          title="Keyboard Shortcuts"
          onClick={() => open("Keyboard Shortcuts")}
        >
          <Keyboard />
        </button>
        <button
          className="ai"
          disabled={!local}
          title={local ? "AI Compose" : "Available on the local PC only"}
          onClick={() => open("AI Compose")}
        >
          <Sparkles />
          AI Compose
        </button>
        <input
          hidden
          ref={file}
          type="file"
          accept=".xm,.s3m,.mod,.it,.astra"
          onChange={(e) => {
            const f = e.target.files[0];
            e.target.value = "";
            if (f && confirmLoss())
              run("Loading…", async () =>
                load(new Uint8Array(await f.arrayBuffer()), [
                  "",
                  "",
                  "Local file",
                  "",
                  0,
                ]),
              );
          }}
        />
        <input
          hidden
          ref={sample}
          type="file"
          accept=".wav"
          onChange={(e) => {
            const f = e.target.files[0];
            e.target.value = "";
            if (f && confirm("Replace the selected instrument?"))
              run("Loading WAV…", () => s.replace(f));
          }}
        />
      </header>
      {!s && !busy && (
        <section className="panel busy">
          <button onClick={() => archive([...startup], false)}>
            Load Sweet Dreams
          </button>
          <button onClick={() => browse()}>Hornet Archive</button>
        </section>
      )}
      {s && listen && <Listen s={s} songs={songs} play={archive} by={browse} />}
      {s && !listen && (
        <>
          <section className="transport panel">
            <div className="now">
              <Cover
                id={s.song[0] === startup[0] ? 0 : 1 + (s.song[1].length % 4)}
              />
              <div>
                <h1>{title}</h1>
                <p>
                  {s.song[0] ? (
                    <Artist credit={s.song[2]} by={browse} />
                  ) : (
                    s.song[2]
                  )}
                </p>
                <div className="meta">
                  <em>{m.format.toUpperCase()}</em>
                  {m.chn} CH <i /> {m.len} Orders
                </div>
              </div>
            </div>
            <div className="player">
              <div className="controls">
                <button
                  title="Previous order"
                  onClick={() => s.seek(Math.max(0, s.order - 1))}
                >
                  <SkipBack />
                </button>
                <button
                  className="play"
                  title={s.playing ? "Pause" : "Play"}
                  onClick={() => (s.playing ? s.pause() : s.play())}
                >
                  {s.playing ? <Pause /> : <Play />}
                </button>
                <button title="Stop" onClick={() => s.stop()}>
                  <Square />
                </button>
                <button title="Next order" onClick={() => s.seek(s.order + 1)}>
                  <SkipForward />
                </button>
                <button
                  className={s.loop ? "on" : ""}
                  title="Repeat"
                  onClick={() => {
                    s.loop = !s.loop;
                    refresh();
                  }}
                >
                  <Repeat2 />
                </button>
              </div>
              <div className="timeline">
                {time(s.time)}
                <input
                  aria-label="Playback position"
                  type="range"
                  min="0"
                  max={s.duration}
                  value={s.time}
                  style={
                    {
                      "--progress": (100 * s.time) / s.duration + "%",
                    } as React.CSSProperties
                  }
                  onChange={(e) => {
                    s.p.seekTime(+e.target.value);
                    const p = s.p.playState;
                    s.row = p.row;
                    s.order = p.ord;
                    s.time = +e.target.value;
                    refresh();
                  }}
                />
                <span>{time(s.duration)}</span>
              </div>
            </div>
            <div className="params">
              <Step
                label="BPM"
                value={s.playing ? s.p.playState.bpm : m.bpm}
                disabled={!s.doc}
                onChange={(n) => timing("bpm", n)}
              />
              <Step
                label="SPEED"
                value={s.playing ? s.p.playState.speed : m.speed}
                disabled={!s.doc}
                onChange={(n) => timing("speed", n)}
              />
              <div className="level">
                <Volume2 />
                <input
                  aria-label="Volume"
                  type="range"
                  value={s.volume}
                  onChange={(e) => {
                    s.volume = +e.target.value;
                    if (s.gain) s.gain.gain.value = s.volume / 100;
                    refresh();
                  }}
                  style={
                    { "--progress": s.volume + "%" } as React.CSSProperties
                  }
                />
                {s.volume}%
              </div>
            </div>
          </section>
          <div className="work">
            <section className="editor panel">
              <div className="toolbar">
                <h2>
                  <Grid2x2 />
                  Pattern<span>{hex(s.pat)}</span>
                </h2>
                <button
                  title="Song Settings"
                  disabled={!s.doc}
                  onClick={() => {
                    s.pause();
                    open("Song Settings");
                  }}
                >
                  <Settings2 />
                </button>
                <button
                  className={"edit " + (edit ? "on" : "")}
                  onClick={() => toggle(!edit)}
                >
                  <Pencil />
                  {edit ? "Editing" : "Edit"}
                </button>
                <button
                  title="Undo"
                  disabled={!s.history.length}
                  onClick={() => s.undo()}
                >
                  <Undo2 />
                </button>
                <button
                  title="Redo"
                  disabled={!s.future.length}
                  onClick={() => s.undo(true)}
                >
                  <Redo2 />
                </button>
                <label>
                  Oct
                  <select value={oct} onChange={(e) => octave(+e.target.value)}>
                    {seq(8).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Step
                  <select
                    value={step}
                    onChange={(e) => advance(+e.target.value)}
                  >
                    {seq(9).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="orders">
                <small>ORDER</small>
                <button onClick={() => s.seek(s.order - 1)}>
                  <ChevronLeft />
                </button>
                <div ref={orders}>
                  {m.xxo.slice(0, m.len).map((n, i) => (
                    <button
                      key={i}
                      title={"Order " + num(i)}
                      className={i === s.order ? "active" : ""}
                      onClick={() => s.seek(i)}
                    >
                      {hex(n)}
                    </button>
                  ))}
                </div>
                <button onClick={() => s.seek(s.order + 1)}>
                  <ChevronRight />
                </button>
                <button
                  disabled={!s.doc}
                  title="Duplicate pattern"
                  onClick={() => s.extend(true)}
                >
                  <Copy />
                </button>
                <button
                  disabled={!s.doc}
                  title="Add pattern"
                  onClick={() => s.extend(false)}
                >
                  <Plus />
                </button>
              </div>
              <Grid s={s} edit={cellEdit} />
            </section>
            <aside>
              <section className="panel instruments">
                <div className="tabs">
                  <button
                    className={!tab ? "on" : ""}
                    onClick={() => switchTab(false)}
                  >
                    <KeyboardMusic />
                    Instruments
                  </button>
                  <button
                    className={tab ? "on" : ""}
                    onClick={() => switchTab(true)}
                  >
                    <AudioWaveform />
                    Samples
                  </button>
                </div>
                {!tab ? (
                  <div className="list">
                    {m.instruments.map((ins, i) => {
                      const id = ins.sub[0]?.sid;
                      const data =
                        id != null && m.samples[id]?.length
                          ? s.p.getSample(id).data
                          : undefined;
                      return (
                        <button
                          key={i}
                          className={s.ins === i ? "chosen" : ""}
                          onClick={() => {
                            s.ins = i;
                            s.audition();
                            refresh();
                          }}
                        >
                          <b>{hex(i + 1)}</b>
                          <span>
                            {ins.name.trim() || "Instrument " + hex(i + 1)}
                          </span>
                          <Wave data={data} color={colors[i % 8]} />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="sampletools">
                    <select
                      value={s.ins}
                      onChange={(e) => {
                        s.ins = +e.target.value;
                        refresh();
                      }}
                    >
                      {m.instruments.map((v, i) => (
                        <option key={i} value={i}>
                          {hex(i + 1)} {v.name}
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={!s.doc}
                      onClick={() => sample.current.click()}
                    >
                      Load WAV
                    </button>
                    <button
                      disabled={!sampleData}
                      onClick={() =>
                        save(
                          wav(sampleData),
                          "Sample-" + hex(s.ins + 1) + ".wav",
                        )
                      }
                    >
                      Save WAV
                    </button>
                    <button
                      disabled={
                        !sampleData || !s.doc || m.instruments[s.ins]?.nsm !== 1
                      }
                      onClick={() => {
                        s.pause();
                        open("Edit Sample");
                      }}
                    >
                      Edit Sample
                    </button>
                  </div>
                )}
                <div className="scope">
                  <div>
                    <small>SAMPLE {hex(s.ins + 1)}</small>
                    <span>
                      {sampleData?.length.toLocaleString("en-US") || 0} pts
                    </span>
                    <button title="Preview" onClick={() => s.audition()}>
                      <Play />
                    </button>
                  </div>
                  <Wave data={sampleData} />
                </div>
              </section>
              <section className="panel hornet">
                <div>
                  <h2>
                    <Globe />
                    Hornet Archive
                  </h2>
                  <button onClick={() => browse()}>
                    Top 100
                    <ArrowUpRight />
                  </button>
                </div>
                <Chart songs={songs} play={archive} by={browse} />
              </section>
            </aside>
          </div>
          <footer>
            <span>
              <i />
              {s.playing ? "Playing" : "Ready"}
            </span>
            <span>
              Order {num(s.order)} / {num(m.len - 1)}
            </span>
            <span>
              Row {hex(s.row)} / {hex(s.rows - 1)}
            </span>
            <span>CH {num(s.ch + 1)}</span>
            <button onClick={() => open("Keyboard Shortcuts")}>
              <kbd>Space</kbd> Play / Pause <kbd>Enter</kbd> Edit Cell
            </button>
            <span className="audioFormat">44.1 kHz · Stereo</span>
            <ProjectLinks />
          </footer>
        </>
      )}
      {(listen || !s) && <ProjectLinks />}
      {modal && (
        <div
          className="back"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          <section
            className={
              "modal panel " + (modal === "Hornet Archive" ? "wide" : "")
            }
          >
            <div>
              <h2>{modal}</h2>
              <button onClick={() => open("")}>
                <X />
              </button>
            </div>
            {modal === "Install AstraTracker" && (
              <>
                {!window.isSecureContext ? (
                  <p>
                    This Wi-Fi connection supports streaming. Open the app over
                    trusted HTTPS to enable installation and offline playback.
                  </p>
                ) : (
                  <>
                    {install ? (
                      <button
                        className="ai"
                        onClick={() => {
                          void install.prompt();
                          promptInstall(undefined);
                          open("");
                        }}
                      >
                        Install app
                      </button>
                    ) : (
                      <p>
                        On iPhone or iPad, open in Safari and choose Share → Add
                        to Home Screen. On Android, open the Chrome menu and
                        choose Install app or Add to Home screen.
                      </p>
                    )}
                    <p>
                      Up to 30 recently opened Hornet tracks are stored on this
                      device. Open the app online once before using it offline.
                    </p>
                  </>
                )}
              </>
            )}
            {modal === "Hornet Archive" && (
              <Archive
                songs={songs}
                play={archive}
                initialArtist={initialArtist}
              />
            )}
            {modal === "AI Compose" && (
              <>
                <p>
                  Codex will compose eight bars on the server. AstraTracker will
                  build an XM module using FM instruments rendered to WAV.
                </p>
                <label>
                  Style
                  <select value={style} onChange={(e) => genre(e.target.value)}>
                    {[
                      "Synthwave",
                      "Chiptune",
                      "Drum & Bass",
                      "Ambient",
                      "House",
                      "Jazz Fusion",
                    ].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Key
                  <select value={key} onChange={(e) => tonic(+e.target.value)}>
                    {notes.map((n, i) => (
                      <option key={n} value={i}>
                        {n.replace("-", "")} minor
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  BPM
                  <input
                    type="number"
                    min={60}
                    max={220}
                    value={tempo}
                    onChange={(e) => bpm(+e.target.value)}
                  />
                </label>
                <button
                  className="ai"
                  disabled={
                    !Number.isInteger(tempo) || tempo < 60 || tempo > 220
                  }
                  onClick={() => {
                    if (confirmLoss())
                      run("Composing with Codex…", async () => {
                        const res = await fetch("/api/compose", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ style, key, bpm: tempo }),
                        });
                        if (!res.ok)
                          throw Error(
                            res.status === 429
                              ? "Codex is already composing a song."
                              : res.status === 403
                                ? "Open AstraTracker at 127.0.0.1 to use Codex."
                                : "Codex could not compose a song. Check your CLI sign-in and try again.",
                          );
                        const plan = await res.json();
                        load(create(plan, tempo, key), [
                          "",
                          plan.title,
                          "Codex • " + style,
                          "XM",
                          0,
                        ]);
                        live.current.dirty = true;
                      });
                  }}
                >
                  <Sparkles />
                  Compose
                </button>
              </>
            )}
            {modal === "Song Settings" && (
              <Arrangement s={s} close={() => open("")} />
            )}
            {modal === "Edit Sample" && (
              <SampleSettings s={s} close={() => open("")} />
            )}
            {modal === "Edit Cell" && (
              <>
                {[
                  "Note",
                  "Instrument",
                  "Volume column",
                  "Effect",
                  "Parameter",
                ].map((k, i) => (
                  <label key={k}>
                    {k}
                    <select
                      value={values[i]}
                      onChange={(e) =>
                        valuesSet(
                          values.map((v, j) => (i === j ? +e.target.value : v)),
                        )
                      }
                    >
                      {seq(
                        [
                          98,
                          m.ins + 1,
                          s.doc ? 256 : 81,
                          s.doc ? 36 : 256,
                          256,
                        ][i],
                      ).map((n) => (
                        <option key={n} value={n}>
                          {i === 0
                            ? pitch(n)
                            : i === 3
                              ? n.toString(36).toUpperCase()
                              : hex(n)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                <button
                  className="ai"
                  onClick={() => {
                    s.change(values);
                    open("");
                  }}
                >
                  <Check />
                  Apply
                </button>
              </>
            )}
            {modal === "Export" && (
              <>
                <button onClick={download}>
                  <Save />
                  {s.doc
                    ? "FastTracker II module (.xm)"
                    : "AstraTracker project (.astra)"}
                </button>
                <button
                  onClick={() =>
                    run("Exporting WAV…", async () => {
                      s.pause();
                      const p = new Studio(s.data, [...s.song], () => {}).p;
                      s.mute.forEach((i) => p.setChannelMute(i, true));
                      save(await render(p), title + ".wav");
                      open("");
                    })
                  }
                >
                  <Download />
                  WAV • 44.1 kHz / 16 bit / Stereo
                </button>
              </>
            )}
            {modal === "Keyboard Shortcuts" && (
              <article>
                Space — Play / Pause
                <br />
                Arrow keys — Move between cells
                <br />
                Enter or double-click — Edit a cell
                <br />Z S X D C V G B H N J M — Preview or enter notes
                <br />Q 2 W 3 E R 5 T 6 Y 7 U — One octave higher
                <br />
                1 — Key off · Delete — Clear cell
                <br />
                Ctrl + Z / Y — Undo / Redo
                <br />
                Ctrl + S — Save
                <p>
                  Turn on Edit to record keyboard input. Click an instrument to
                  select it. Click a channel header to mute or unmute it.
                </p>
              </article>
            )}
          </section>
        </div>
      )}
      {busy && (
        <div className="back">
          <div className="busy">
            <LoaderCircle />
            {busy}
          </div>
        </div>
      )}
      {error && (
        <button className="error" onClick={() => fail("")}>
          {error}
          <X />
        </button>
      )}
    </main>
  );
}
