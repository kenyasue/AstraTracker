import { spawn } from "node:child_process";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
let busy = false;
export const maxDuration = 150;
export async function POST(req: Request) {
  const host = req.headers.get("host");
  if (
    !host ||
    !/^127\.0\.0\.1(:\d+)?$|^localhost(:\d+)?$/.test(host) ||
    req.headers.get("origin") !== "http://" + host ||
    req.headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  if (busy) return new Response(null, { status: 429 });
  const { style, bpm, key } = await req.json();
  if (
    ![
      "Synthwave",
      "Chiptune",
      "Drum & Bass",
      "Ambient",
      "House",
      "Jazz Fusion",
    ].includes(style) ||
    !Number.isInteger(bpm) ||
    bpm < 60 ||
    bpm > 220 ||
    !Number.isInteger(key) ||
    key < 0 ||
    key > 11
  )
    return new Response(null, { status: 400 });
  const dir = await mkdtemp(join(tmpdir(), "astra-"));
  busy = true;
  try {
    const series = (n: number, max: number) => ({
      type: "array",
      items: { type: "integer", minimum: 0, maximum: max },
      minItems: n,
      maxItems: n,
    });
    const properties = {
      title: { type: "string" },
      roots: series(8, 11),
      lead: series(64, 24),
      bass: series(16, 12),
      kick: series(16, 1),
      snare: series(16, 1),
      hat: series(16, 1),
    };
    await writeFile(
      join(dir, "schema.json"),
      JSON.stringify({
        type: "object",
        properties,
        required: Object.keys(properties),
        additionalProperties: false,
      }),
    );
    const windows = process.platform === "win32";
    const cli =
      process.env.CODEX_JS ||
      join(
        process.env.APPDATA || "",
        "npm/node_modules/@openai/codex/bin/codex.js",
      );
    const args = [
      "exec",
      "--ignore-user-config",
      "--skip-git-repo-check",
      "--ephemeral",
      "--sandbox",
      "read-only",
      "-c",
      'model_reasoning_effort="low"',
      "--output-schema",
      "schema.json",
      "-o",
      "song.json",
      "-",
    ];
    await new Promise<void>((resolve, reject) => {
      const p = spawn(
        windows ? process.execPath : "codex",
        windows ? [cli, ...args] : args,
        {
          cwd: dir,
          windowsHide: true,
          stdio: ["pipe", "ignore", "ignore"],
          timeout: 125000,
        },
      );
      p.on("error", reject);
      p.on("close", (code) => (code === 0 ? resolve() : reject(Error())));
      p.stdin.on("error", reject);
      p.stdin.end(
        "Only compose music as JSON. No tools. Create a memorable 8 bar " +
          style +
          " tracker piece, " +
          bpm +
          " BPM, minor key pitch class " +
          key +
          " (C=0). Short ASCII title. roots are chord root semitones above tonic per bar. lead is 8 eighth notes per bar, semitones 1-24 (1=tonic), 0 rest, develop a hook with variation. bass is 16 sixteenth steps repeated per bar, 0 rest, 1=root, 8=fifth. Binary drum patterns per sixteenth.",
      );
    });
    const result = JSON.parse(await readFile(join(dir, "song.json"), "utf8"));
    for (const [k, v] of Object.entries(properties))
      if (
        "minItems" in v &&
        (!Array.isArray(result[k]) ||
          result[k].length !== v.minItems ||
          result[k].some(
            (x: number) => !Number.isInteger(x) || x < 0 || x > v.items.maximum,
          ))
      )
        throw Error();
    return Response.json(result);
  } catch {
    return Response.json(
      {
        error:
          "Codex could not compose a song. Check your CLI sign-in and settings.",
      },
      { status: 503 },
    );
  } finally {
    busy = false;
    await rm(dir, { recursive: true, force: true });
  }
}
