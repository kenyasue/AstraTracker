import { useMemo, useState, memo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Search,
  X,
  Download,
} from "lucide-react";
import type { Song } from "../lib/studio";
import downloads from "../lib/downloads.json";
import { Cover } from "./art";

const chart: Record<string, { downloads: number; id: number }> = downloads;
const count = (s: Song) => chart[s[0]]?.downloads ?? 0;
const popular = (a: Song, b: Song) =>
  count(b) - count(a) || b[4] - a[4] || a[1].localeCompare(b[1], "en");
const source =
  "https://modarchive.org/index.php?request=view_chart&query=tophits";
const ranks = new Map(
  Object.keys(chart)
    .sort((a, b) => chart[b].downloads - chart[a].downloads)
    .map((path, i) => [path, i + 1]),
);
const artists = (credit: string) =>
  credit
    .split(/\s+of\s+/i)[0]
    .split(/\s*(?:,| & | and | \+ | \/ )\s*/i)
    .map((name) => name.trim().replace(/^lizardking$/i, "Lizardking"))
    .filter(Boolean);
const names: Record<string, string> = {
  "1993/2nd_pm.zip": "Second Reality",
  "1993/2nd_skav.zip": "Second Reality (Intro & Finale)",
};
type Props = {
  songs: Song[];
  play: (song: Song) => void;
  by: (artist: string) => void;
};
export function Artist({ credit, by }: { credit: string; by: Props["by"] }) {
  return (
    <span className="credits" title={credit}>
      {artists(credit).map((name, i) => (
        <span key={i}>
          {i > 0 ? ", " : ""}
          <button className="artist" onClick={() => by(name)}>
            {name}
          </button>
        </span>
      ))}
    </span>
  );
}
export function Track({
  song,
  play,
  by,
  compact = false,
  current = false,
}: { song: Song; compact?: boolean; current?: boolean } & Pick<
  Props,
  "play" | "by"
>) {
  const [path, title, credit, fmt] = song,
    entry = chart[path],
    rank = ranks.get(path);
  const name = names[path] || title;
  return (
    <div className="song" aria-current={current ? "true" : undefined}>
      <b className="rank">
        {rank && rank <= 100 ? rank.toString().padStart(2, "0") : "–"}
      </b>
      <Cover id={rank || title.length} />
      <button
        className="trackPlay"
        aria-label={"Play " + name}
        onClick={() => play([...song])}
      >
        <Play />
      </button>
      <div className="songInfo">
        <strong title={title}>{name}</strong>
        <Artist credit={credit} by={by} />
      </div>
      {!compact && <time>{path.slice(0, 4)}</time>}
      <em>{fmt}</em>
      {!compact &&
        (entry ? (
          <a
            className="downloads"
            title="View download stats on The Mod Archive"
            href={"https://modarchive.org/module.php?" + entry.id}
            target="_blank"
            rel="noreferrer"
          >
            <Download />
            {entry.downloads.toLocaleString("en-US")}
          </a>
        ) : (
          <span className="downloads" title="Download count unavailable">
            —
          </span>
        ))}
    </div>
  );
}
export const topSongs = (songs: Song[]) =>
  songs
    .filter((s) => count(s) > 0)
    .sort(popular)
    .slice(0, 100);
export const Chart = memo(function Chart({ songs, play, by }: Props) {
  const top = useMemo(() => topSongs(songs), [songs]);
  return (
    <div className="tracks">
      {top.map((song) => (
        <Track compact key={song[0]} song={song} play={play} by={by} />
      ))}
    </div>
  );
});
const initial = {
  top: true,
  artist: "",
  query: "",
  fmt: "",
  year: "",
  sort: "Popularity",
  offset: 0,
};
export function Archive({
  songs,
  play,
  initialArtist,
}: {
  songs: Song[];
  play: Props["play"];
  initialArtist: string;
}) {
  const [filter, set] = useState({
    ...initial,
    top: !initialArtist,
    artist: initialArtist,
  });
  const { top, artist, query, fmt, year, sort, offset } = filter;
  function change(fields: Partial<typeof initial>) {
    set({ ...filter, offset: 0, ...fields });
  }
  const by = (name: string) => set({ ...initial, top: false, artist: name });
  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    const matches = songs.filter(
      (s) =>
        (!top || (ranks.get(s[0]) ?? Infinity) <= 100) &&
        (!artist ||
          artists(s[2]).some(
            (a) => a.toLowerCase() === artist.toLowerCase(),
          )) &&
        (!year || s[0].startsWith(year + "/")) &&
        (!fmt || s[3] === fmt) &&
        (!q || s.slice(0, 3).join(" ").toLowerCase().includes(q)),
    );
    return matches.sort((a, b) => {
      if (sort === "Title") return a[1].localeCompare(b[1], "en");
      if (sort === "Artist")
        return a[2].localeCompare(b[2], "en") || popular(a, b);
      if (sort === "Rating") return b[4] - a[4] || popular(a, b);
      if (sort === "Newest" || sort === "Oldest")
        return (
          (sort === "Newest" ? -1 : 1) *
            a[0].slice(0, 4).localeCompare(b[0].slice(0, 4)) || popular(a, b)
        );
      return popular(a, b);
    });
  }, [songs, artist, top, fmt, year, query, sort]);
  return (
    <>
      <div className="collections">
        <button className={top ? "active" : ""} onClick={() => set(initial)}>
          Top 100
        </button>
        <button
          className={!top && !artist ? "active" : ""}
          onClick={() => set({ ...initial, top: false })}
        >
          All tracks
        </button>
        {["Elwood", "Lizardking"].map((a) => (
          <button
            key={a}
            className={artist === a ? "active" : ""}
            onClick={() => by(a)}
          >
            {a}
          </button>
        ))}
      </div>
      {artist && (
        <button
          className="artistFilter"
          title="Clear artist"
          onClick={() => change({ artist: "" })}
        >
          {artist}
          <X />
        </button>
      )}
      <div className="search">
        <Search />
        <input
          autoFocus
          aria-label="Search tracks"
          placeholder={
            artist
              ? "Search this artist"
              : "Search all tracks by title or artist"
          }
          value={query}
          onChange={(e) => change({ query: e.target.value, top: false })}
        />
      </div>
      <div className="filters">
        <select
          aria-label="Archive year"
          value={year}
          onChange={(e) => change({ year: e.target.value })}
        >
          <option value="">All years</option>
          {Array.from({ length: 8 }, (_, i) => (
            <option key={i}>{1991 + i}</option>
          ))}
        </select>
        <select
          aria-label="Format"
          value={fmt}
          onChange={(e) => change({ fmt: e.target.value })}
        >
          <option value="">All formats</option>
          {["XM", "MOD", "S3M", "IT"].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <select
          aria-label="Sort by"
          value={sort}
          onChange={(e) => change({ sort: e.target.value })}
        >
          {["Popularity", "Rating", "Newest", "Oldest", "Title", "Artist"].map(
            (o) => (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
      </div>
      <div className="results" key={JSON.stringify(filter)}>
        {results.slice(offset, offset + 30).map((song) => (
          <Track key={song[0]} song={song} play={play} by={by} />
        ))}
        {!results.length && (
          <div className="empty">
            No tracks found.{" "}
            <button onClick={() => by("")}>Clear filters</button>
          </div>
        )}
      </div>
      <div className="chartNote">
        Top 100 by{" "}
        <a href={source} target="_blank" rel="noreferrer">
          The Mod Archive downloads
        </a>{" "}
        among matched Hornet tracks · Dec 2026. Unranked tracks follow by Hornet
        rating.
      </div>
      <div className="pagination">
        <button
          aria-label="Previous page"
          disabled={!offset}
          onClick={() => change({ offset: offset - 30 })}
        >
          <ChevronLeft />
        </button>
        {results.length ? offset + 1 : 0} –{" "}
        {Math.min(results.length, offset + 30)} /{" "}
        {results.length.toLocaleString("en-US")} tracks
        <button
          aria-label="Next page"
          disabled={offset + 30 >= results.length}
          onClick={() => change({ offset: offset + 30 })}
        >
          <ChevronRight />
        </button>
      </div>
    </>
  );
}
