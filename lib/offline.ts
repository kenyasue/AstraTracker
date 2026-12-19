const bucket = "astra-tracks-v1";
const url = (path: string) => "/api/music?path=" + encodeURIComponent(path);
export async function savedTracks() {
  try {
    return (await (await caches.open(bucket)).keys())
      .map((r) => new URL(r.url).searchParams.get("path"))
      .filter(Boolean) as string[];
  } catch {
    return [];
  }
}
export async function songBytes(path: string) {
  const key = url(path);
  const cache = await window.caches?.open(bucket).catch(() => undefined);
  const cached = await cache?.match(key);
  if (cached) return new Uint8Array(await cached.arrayBuffer());
  if (!navigator.onLine)
    throw Error("This track is not saved. Choose a track from Offline.");
  const res = await fetch(key);
  if (!res.ok) throw Error("Could not load this song. Try another track.");
  const data = new Uint8Array(await res.arrayBuffer());
  if (cache) {
    try {
      await cache.put(key, new Response(data));
      const keys = await cache.keys();
      const removable = keys.filter((r) => !r.url.includes("elw-swee.zip"));
      for (const r of removable.slice(0, Math.max(0, keys.length - 30)))
        await cache.delete(r);
    } catch {
      /* Playback still works if browser storage is full. */
    }
  }
  return data;
}
