import { mkdir, readFile, writeFile } from "node:fs/promises";
import { unzipSync } from "fflate";
export async function GET(req: Request) {
  const path = new URL(req.url).searchParams.get("path") || "";
  if (!/^199[1-8]\/(?:[a-z0-9-]+\/)?[\w-][\w.-]*\.zip$/i.test(path))
    return new Response(null, { status: 400 });
  try {
    const file = ".cache/" + path.replaceAll("/", "_");
    let zip: Uint8Array;
    try {
      zip = await readFile(file);
    } catch {
      const res = await fetch("https://www.hornet.org/music/songs/" + path, {
        signal: AbortSignal.timeout(20000),
        redirect: "error",
      });
      if (!res.ok || Number(res.headers.get("content-length")) > 12e6)
        throw Error();
      zip = new Uint8Array(await res.arrayBuffer());
      if (zip.length > 12e6) throw Error();
      await mkdir(".cache", { recursive: true });
      await writeFile(file, zip);
    }
    let picked = false;
    const files = unzipSync(zip, {
      filter: (f) =>
        !picked &&
        f.originalSize < 16e6 &&
        /\.(xm|mod|s3m|it)$/i.test(f.name) &&
        (picked = true),
    });
    const data = Object.values(files)[0];
    if (!data) throw Error();
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "public,max-age=86400",
      },
    });
  } catch {
    return new Response("Could not download the track from Hornet.", { status: 502 });
  }
}
