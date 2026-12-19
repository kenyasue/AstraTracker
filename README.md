# AstraTracker

**[▶ Launch live demo](https://astrotracker.yasue.org/)** · [Watch the trailers](#trailers) · [Run locally](#quick-start)

[![AstraTracker — watch the web and mobile trailers](media/AstraTracker.webp)](#trailers)

**Edit tracker music in your browser. Take the same songs with you on your phone.**

AstraTracker is a Next.js and Web Audio tracker with two views. **Studio** puts the pattern editor, instrument list and sample waveform on one screen. **Listen** opens by default on phones and puts playback controls above the Hornet Archive chart.

Try the [live demo](https://astrotracker.yasue.org/) without installing anything. Press **Space** on desktop or tap **Play** on your phone to hear “Sweet Dreams” by Elwood. [AI Compose](#compose-with-codex) requires a local installation.

## Trailers

**Web Studio** · 28 seconds · [Download MP4](media/AstraTracker-web.mp4?raw=true)

https://github.com/user-attachments/assets/57d852c1-6839-4dbb-980d-6ce48d94169d

<details>
<summary><strong>Mobile player</strong> · 28 seconds · Portrait</summary>

https://github.com/user-attachments/assets/e06fb9e6-f9d1-4fe7-8f92-64d9c98109c9

[Download the mobile trailer](media/AstraTracker-mobile.mp4?raw=true)

</details>

<details>
<summary><strong>Web + mobile</strong> · 21 seconds · Vertical social cut</summary>

https://github.com/user-attachments/assets/d77dfb0e-243d-45ca-ade6-06862b3d0d00

[Download the social cut](media/AstraTracker-social.mp4?raw=true)

</details>

Soundtrack for all three trailers — [“Sweet Dreams” by Elwood](https://modarchive.org/index.php?query=62274&request=view_by_moduleid), rendered from the [Hornet Archive XM](https://www.hornet.org/music/songs/1996/e/elw-swee.zip). The original music belongs to its rights holder.

## Quick start

Use Node.js 24 and npm. From the project directory, run the following commands.

```sh
npm ci
npm run dev
```

Open [AstraTracker on your computer](http://127.0.0.1:3000). Press **Space** to play “Sweet Dreams” or use **Open** to load a local XM, MOD, S3M, IT or AstraTracker project. The first download of an archive track needs an internet connection. The server caches ZIP files in `.cache`.

For a production build, run `npm run build` and then `npm start`. Run `npm test` to check the audio renderer, XM serialization and catalog.

## Edit a song in Studio

1. Click an instrument to select and preview it. Click a channel header to mute or unmute it. Scroll horizontally to reach more channels.
2. Select a pattern in the order list. Double-click a cell to edit its note, instrument, volume and effect. Turn on **Edit** to enter notes from your keyboard.
3. Use **Song Settings** to edit the title, playback order, channel count or pattern length. Save a copy before making structural or sample changes. Undo and redo cover cell edits.
4. Choose **Save** for an editable file or **Export** for a stereo WAV.

| Shortcut | Action |
| --- | --- |
| Space | Play or pause |
| Escape | Close a dialog or stop playback |
| Arrow keys | Move between cells |
| Enter | Edit the selected cell |
| Z S X D C V G B H N J M | Preview or enter notes |
| Q 2 W 3 E R 5 T 6 Y 7 U | Play one octave higher |
| 1 | Insert a key-off event |
| Delete or Backspace | Clear the cell |
| Ctrl + Z / Ctrl + Y | Undo or redo a cell edit |
| Ctrl + S | Save |

Pattern numbers, rows, instrument numbers, volume commands and effect parameters use hexadecimal notation. XM volume values from `10` to `50` correspond to levels 0 through 64.

### Samples and file formats

- **XM 1.04** saves directly to XM. In **Samples**, loading a WAV replaces the selected instrument with a single sample. Imports are limited to 60 seconds and converted to mono at 8,363 Hz. Set volume, pan, transposition and loop points, or reverse and normalize the waveform.
- **Other supported modules** save as `.astra` projects containing the original module and cell edits. Reopen them with **Open**.
- **WAV export** renders 44.1 kHz, 16-bit stereo audio for songs up to about ten minutes long.

AstraTracker does not yet support envelope editing, multisample key mapping or MIDI input. Some effects may sound different from FastTracker II.

## Explore the Hornet Archive

Select **Top 100** in Studio or **Browse** in Listen. Search **All tracks** by title or artist, filter by archive year and format, or click an artist name to find their catalog, including collaborations. Elwood and Lizardking have dedicated shortcuts.

The local index contains 6,603 entries from the [Hornet songs archive](https://www.hornet.org/music/songs/). The player opens the first supported module in each ZIP. Some archives may be missing, mislabeled or compressed in an unsupported format. Run `node catalog.mjs` to rebuild the index.

The chart uses a December 2026 snapshot of [The Mod Archive’s most downloaded modules](https://modarchive.org/index.php?request=view_chart&query=tophits). Of the first 1,000 entries, 114 were matched to playable Hornet files. The 100 with the most downloads make up this chart. **Popularity** lists tracks with known download counts first and sorts the rest by Hornet rating. The counts and source IDs in [downloads.json](lib/downloads.json) do not update automatically.

## Listen on a phone

Run `npm run build` and then `npm run mobile` on your computer. Connect your phone to the same trusted network and open the printed URL or scan `.cache/mobile-qr.png`. The mobile server defaults to a private IPv4 address on port 3100. Set `MOBILE_HOST` and `MOBILE_PORT` to override them. This server accepts GET and HEAD requests and keeps the Codex composition endpoint off the LAN.

**Listen** offers playback, next and previous tracks, shuffle and repeat. Switch to **Studio** to edit. For supported songs, a worker renders a temporary WAV on the device for native playback. Longer songs over about 6 minutes 15 seconds and edited non-XM modules use live playback. Lock-screen controls and background playback depend on the browser and operating system.

### Install and listen offline

The LAN HTTP address supports streaming. To install the app and use offline playback on a phone, serve the production build over HTTPS with a certificate trusted by the device. Set `MOBILE_CERT` and `MOBILE_KEY` to the certificate chain and private key PEM paths before starting the mobile server. Use the hostname covered by the certificate and keep private keys outside `public`.

Open the app online once. On iPhone or iPad, use **Share → Add to Home Screen** in Safari. On Android, choose **Install app** or **Add to Home screen** in Chrome. **Offline** keeps up to 30 opened Hornet tracks on the device, prioritizing the startup song. The browser may clear cached data under storage pressure.

## Compose with Codex

Install the Codex CLI under the account running the local server and sign in with `codex login`. On Windows, AstraTracker expects a global npm installation. Set `CODEX_JS` to the full path of `codex.js` for another location. On other platforms, make sure `codex` is on your PATH.

Open **AI Compose** on the local PC, choose a style, minor key and tempo, then click **Compose**. Codex writes eight bars of chord roots, lead, bass and drum patterns. The browser synthesizes eight FM instruments, renders each to 16-bit PCM WAV and delta-encodes the samples into an editable XM module.

Try the generated example **Neon Run** as an [XM module](examples/Neon-Run.xm) or [stereo WAV](examples/Neon-Run.wav).

The server runs [codex exec](https://developers.openai.com/codex/noninteractive/) in a temporary directory with a read-only sandbox, structured output and ephemeral sessions. It sends composition instructions and settings, leaving your open module on the device. Generation uses the signed-in account’s quota. The endpoint accepts same-origin HTTP requests on localhost or 127.0.0.1 only.

