import { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat1,
  Search,
  WifiOff,
  Download,
  Shuffle,
  Headphones,
} from "lucide-react";
import type { Studio, Song } from "../lib/studio";
import { Artist, Track, topSongs } from "./archive";
import { Cover } from "./art";
import { savedTracks } from "../lib/offline";

const clock = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
type Props = {
  s: Studio;
  songs: Song[];
  play: (song: Song) => void;
  by: (artist?: string) => void;
};
export function Listen({ s, songs, play, by }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [native, ready] = useState<Studio>(),
    [elapsed, at] = useState(0),
    [running, mark] = useState(false);
  const [saved, store] = useState<string[]>([]),
    [offline, toggle] = useState(!navigator.onLine);
  const [shuffle, mix] = useState(false),
    [loop, repeat] = useState(s.loop);
  const top = useMemo(() => topSongs(songs), [songs]);
  const queue = useMemo(
    () =>
      offline
        ? saved
            .map((path) => songs.find((t) => t[0] === path))
            .filter(Boolean)
            .reverse()
        : top,
    [songs, top, saved, offline],
  );
  const rows = useMemo(
    () =>
      queue.map((song) => (
        <Track
          key={song[0]}
          song={song}
          compact
          play={play}
          by={by}
          current={song[0] === s.song[0]}
        />
      )),
    [queue, s, play, by],
  );
  const active = native === s;
  const position = active ? elapsed : s.time / 1000,
    duration = (active && audio.current?.duration) || s.duration / 1000;
  const playing = active ? running : s.playing;
  const advance = useRef<() => void>(() => {});
  function skip(dir: number) {
    if (!queue.length || s.dirty) return;
    const i = queue.findIndex((t) => t[0] === s.song[0]);
    const delta =
      shuffle && dir > 0 && queue.length > 1
        ? 1 + Math.floor(Math.random() * (queue.length - 1))
        : dir;
    const next =
      i < 0
        ? dir === 1
          ? 0
          : queue.length - 1
        : (i + queue.length + delta) % queue.length;
    play([...queue[next]]);
  }
  function seek(sec: number) {
    sec = Math.max(0, Math.min(duration, sec));
    if (active) {
      audio.current.currentTime = sec;
      at(sec);
    } else {
      s.p.seekTime(sec * 1000);
      s.time = sec * 1000;
      s.update();
    }
  }
  function start() {
    if (active) audio.current.play().catch(() => mark(false));
    else s.play();
  }
  function pause() {
    if (active) audio.current.pause();
    else s.pause();
  }
  useEffect(() => {
    const disconnected = () => toggle(true);
    window.addEventListener("offline", disconnected);
    return () => window.removeEventListener("offline", disconnected);
  }, []);
  useEffect(() => {
    let cancelled = false;
    savedTracks().then((v) => {
      if (!cancelled) store(v);
    });
    const el = audio.current;
    let uri = "";
    ready(undefined);
    mark(false);
    at(0);
    if (
      !("Worker" in window) ||
      s.duration > 375000 ||
      (!s.doc && s.history.length)
    )
      return () => {
        cancelled = true;
      };
    const worker = new Worker("/listen-worker.js");
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (cancelled || !data) return;
      uri = URL.createObjectURL(data);
      el.src = uri;
      el.onloadedmetadata = () => {
        if (cancelled) return;
        const autoplay = s.playing;
        if (autoplay) s.pause();
        el.currentTime = Math.max(0, Math.min(s.time / 1000, el.duration));
        el.volume = s.volume / 100;
        at(el.currentTime);
        ready(s);
        if (autoplay)
          el.play().catch(() => {
            if (!cancelled) {
              ready(undefined);
              s.play();
            }
          });
      };
    };
    worker.postMessage({
      bytes: s.doc ? s.data : s.bytes,
      mute: [...s.mute],
    });
    return () => {
      cancelled = true;
      worker.terminate();
      if (uri && el.readyState > 0) {
        s.time = el.currentTime * 1000;
        s.p.seekTime(s.time);
        s.order = s.p.playState.ord;
        s.row = s.p.playState.row;
      }
      el.onloadedmetadata = null;
      el.pause();
      el.removeAttribute("src");
      el.load();
      if (uri) URL.revokeObjectURL(uri);
    };
  }, [s]);
  useEffect(() => {
    advance.current = () => skip(1);
    if (!("mediaSession" in navigator) || !("MediaMetadata" in window)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: s.song[1],
      artist: s.song[2],
      album: "AstraTracker",
      artwork: [{ src: "/astra-512.png", sizes: "512x512", type: "image/png" }],
    });
    const actions: Partial<
      Record<MediaSessionAction, MediaSessionActionHandler>
    > = {
      play: start,
      pause,
      previoustrack: () => skip(-1),
      nexttrack: () => skip(1),
      seekto: (e) => seek(e.seekTime),
      stop: () => {
        pause();
        seek(0);
      },
    };
    for (const [a, f] of Object.entries(actions))
      try {
        session.setActionHandler(a as MediaSessionAction, f);
      } catch {}
    return () => {
      for (const a of Object.keys(actions))
        try {
          session.setActionHandler(a as MediaSessionAction, null);
        } catch {}
    };
  }, [s, active, shuffle, queue]);
  useEffect(() => {
    if ("mediaSession" in navigator)
      navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);
  return (
    <div className="listen">
      <audio
        ref={audio}
        loop={loop}
        onPlay={() => mark(true)}
        onPause={() => mark(false)}
        onTimeUpdate={(e) => at(e.currentTarget.currentTime)}
        onEnded={() => {
          mark(false);
          advance.current();
        }}
      />
      <section className="deck panel">
        <div className="now">
          <Cover
            id={s.song[0].includes("elw-swee") ? 0 : 1 + (s.song[1].length % 4)}
          />
          <div>
            <small>
              <Headphones /> NOW PLAYING
            </small>
            <h1>{s.song[1]}</h1>
            <p>
              {s.song[0] ? <Artist credit={s.song[2]} by={by} /> : s.song[2]}
            </p>
            <div className="meta">
              <em>{s.m.format.toUpperCase()}</em>
              {s.m.chn} CH <i />
              {s.m.bpm} BPM{" "}
              {saved.includes(s.song[0]) && (
                <Download aria-label="Available offline" />
              )}
            </div>
          </div>
        </div>
        <div className="timeline">
          {clock(position)}
          <input
            type="range"
            aria-label="Playback position"
            min={0}
            step={0.1}
            max={duration}
            value={position}
            onChange={(e) => seek(+e.target.value)}
            style={
              {
                "--progress": (100 * position) / duration + "%",
              } as React.CSSProperties
            }
          />
          {clock(duration)}
        </div>
        <div className="listenControls">
          <button
            aria-label="Shuffle"
            aria-pressed={shuffle}
            onClick={() => mix(!shuffle)}
          >
            <Shuffle />
          </button>
          <button
            aria-label="Previous track"
            disabled={s.dirty || !queue.length}
            onClick={() => skip(-1)}
          >
            <SkipBack />
          </button>
          <button
            aria-label={playing ? "Pause" : "Play"}
            className="listenPlay"
            onClick={() => (playing ? pause() : start())}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            aria-label="Next track"
            disabled={s.dirty || !queue.length}
            onClick={() => skip(1)}
          >
            <SkipForward />
          </button>
          <button
            aria-label="Repeat track"
            aria-pressed={loop}
            onClick={() => {
              s.loop = !loop;
              repeat(!loop);
            }}
          >
            <Repeat1 />
          </button>
        </div>
      </section>
      <section className="panel queue">
        <div className="queueNav">
          <button aria-pressed={!offline} onClick={() => toggle(false)}>
            Top 100
          </button>
          <button aria-pressed={offline} onClick={() => toggle(true)}>
            <WifiOff />
            Offline · {saved.length}
          </button>
          <button aria-label="Search Hornet Archive" onClick={() => by()}>
            <Search />
            Browse
          </button>
        </div>
        <div className="tracks" key={String(offline)}>
          {rows}
          {offline && !saved.length && (
            <p>
              {window.isSecureContext
                ? "Play a Hornet track to save it here. Up to 30 tracks are kept on this device."
                : "Offline listening needs HTTPS. You can still stream over Wi-Fi."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
