// Captures the real Daylight app (the DEMO build) for the website.
//
// 1. Seed the demo data: python ../daylight-2/demo/seed_demo.py && python tools/seed_site_demo.py
// 2. Start the demo build with WebView2 debugging, from daylight-2:
//      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS="--remote-debugging-port=9223" pnpm tauri dev --config src-tauri/tauri.demo.conf.json
// 3. node tools/capture-app.mjs [plan.json]     (Node 22: it uses the global WebSocket)
//
// Inside the demo window only, for the length of this script, it:
//   - sets the clock (Date) to the shot's time of day, so the sky, greeting, agenda and dial agree;
//   - answers the app's now_playing call with the site's made-up song, so nothing from the
//     owner's own Spotify can end up in a picture, and swallows media controls;
//   - picks the Sky theme and hides the time debug panel.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Fresh demo data first (also wipes anything the demo app logged from the PC's own Spotify meanwhile).
const seed = spawnSync("python", [fileURLToPath(new URL("./seed_site_demo.py", import.meta.url))], { encoding: "utf8" });
if (seed.status !== 0) throw new Error(`seed failed: ${seed.stderr}`);
if (!/tracks: Daylight Sessions - [^;]+; Daylight Sessions - [^;]+; Daylight Sessions - [^;\n]+\n/.test(seed.stdout)) throw new Error(`unexpected music history: ${seed.stdout}`);

const PORT = 9223;
const OUT = new URL("../public/app/", import.meta.url);

const COVER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="600" height="600">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f7a"/><stop offset="0.62" stop-color="#c0567a"/><stop offset="1" stop-color="#ffb05a"/></linearGradient>
<radialGradient id="u" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff4dc"/><stop offset="0.45" stop-color="#ffb05a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffb05a" stop-opacity="0"/></radialGradient></defs>
<rect width="100" height="100" fill="url(#s)"/><circle cx="68" cy="70" r="30" fill="url(#u)"/><circle cx="68" cy="70" r="9" fill="#fff4dc" opacity="0.95"/>
<path d="M0 100 V84 H6 V78 H11 V86 H16 V72 H20 V68 H24 V80 H30 V75 H35 V88 H41 V70 H44 V64 H47 V70 H50 V82 H56 V77 H62 V90 H70 V80 H75 V74 H80 V85 H86 V79 H92 V87 H100 V100 Z" fill="#2b2f7a" opacity="0.88"/></svg>`;
const COVER_URL = `data:image/svg+xml;base64,${Buffer.from(COVER).toString("base64")}`;

// Runs in the page before any of its own code, on every load.
const INIT = `(() => {
  const saved = localStorage.getItem("__siteShot");
  if (!saved) return;
  const shot = JSON.parse(saved);
  // The clock.
  const RealDate = Date;
  const [h, m] = shot.time.split(":").map(Number);
  const target = new RealDate(); target.setHours(h, m, 0, 0);
  const offset = target.getTime() - RealDate.now();
  class ShotDate extends RealDate {
    constructor(...args) { if (args.length === 0) super(RealDate.now() + offset); else super(...args); }
    static now() { return RealDate.now() + offset; }
  }
  window.Date = ShotDate;
  // The theme, and any other saved setting the shot asks for.
  localStorage.setItem("theme-v2", shot.theme || "sky");
  localStorage.setItem("musicSkyTint", "off");
  for (const [key, value] of Object.entries(shot.storage || {})) localStorage.setItem(key, value);
  // The song.
  const startedAt = performance.now();
  const track = (art) => shot.song ? ({
    title: "Rooftop at 17:10", artist: "Daylight Sessions", album: "Golden Hour",
    playing: shot.song === "playing",
    positionMs: 96000 + (shot.song === "playing" ? Math.round(performance.now() - startedAt) : 0),
    durationMs: 214000, art: art ? ${JSON.stringify(COVER_URL)} : null,
    shuffle: false, repeat: "off", canSeek: true, canShuffle: true, canRepeat: true,
  }) : null;
  // Tauri's invoke can't be replaced, but its IPC goes through fetch("http://ipc.localhost/<command>"),
  // read at call time: answer the music commands here, pass everything else on.
  const realFetch = window.fetch.bind(window);
  const json = (value) => Promise.resolve(new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json", "Tauri-Response": "ok" } }));
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input && input.url;
    const match = url && /ipc\\.localhost\\/([a-z_]+)/.exec(url);
    if (match) {
      const cmd = match[1];
      if (cmd === "now_playing") {
        let args = {};
        try { args = JSON.parse(init && init.body || "{}"); } catch {}
        return json(track(args.includeArt));
      }
      if (cmd === "media_control" || cmd === "set_spotify_volume") return json(null);
    }
    return realFetch(input, init);
  };
  localStorage.setItem("lastSpotifyTrack", JSON.stringify({ title: "Rooftop at 17:10", artist: "Daylight Sessions", album: "Golden Hour", art: ${JSON.stringify(COVER_URL)}, seenAt: Date.now() }));
  // Hide the testing panel.
  const style = () => {
    const tag = document.createElement("style");
    tag.textContent = ".pointer-events-none.fixed.right-4.bottom-4.z-50 { display: none !important; }" + (shot.css || "");
    document.head.appendChild(tag);
  };
  if (document.head) style(); else document.addEventListener("DOMContentLoaded", style);
})();`;

const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
const target = targets.find((t) => t.type === "page" && /localhost:1430\/(?!mini|note)/.test(t.url)) ?? targets[0];
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = reject)));
let seq = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) pending.get(message.id)(message), pending.delete(message.id);
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const n = ++seq;
    pending.set(n, resolve);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send("Page.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: INIT });

const plan = JSON.parse(readFileSync(process.argv[2] ?? new URL("./capture-plan.json", import.meta.url), "utf8"));
for (const shot of plan) {
  const { name, route = "/", time = "17:10", width = 1280, height = 800, scale = 2, settle = 3500, before, transparent = false } = shot;
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
  await send("Emulation.setDefaultBackgroundColorOverride", transparent ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
  await evaluate(`localStorage.setItem("__siteShot", ${JSON.stringify(JSON.stringify(shot))}); location.href = "http://localhost:1430${route}"; true`);
  await wait(settle);
  if (before) {
    await evaluate(before);
    await wait(1200);
  }
  // Guard: never save a picture with anything but the made-up song in the player.
  const playing = await evaluate(`import("/src/lib/nowPlaying.ts").then((m) => { const s = m.useNowPlayingStore.getState(); return [s.track && s.track.title, s.last && s.last.title].join("|"); })`);
  if (playing !== "Rooftop at 17:10|Rooftop at 17:10" && playing !== "|Rooftop at 17:10") {
    console.log("SKIPPED", name, "- the player shows something else:", playing ? "(another track)" : playing);
    continue;
  }
  const shotData = await send("Page.captureScreenshot", { format: "png" });
  const file = new URL(`${name}.png`, OUT);
  mkdirSync(dirname(file.pathname.replace(/^\/(\w:)/, "$1")), { recursive: true });
  writeFileSync(file, Buffer.from(shotData.result.data, "base64"));
  console.log("saved", name, route, time);
}

// Leave the demo app as it was: real clock, no stand-in song.
await evaluate(`localStorage.removeItem("__siteShot"); true`);
await send("Emulation.clearDeviceMetricsOverride");
await send("Emulation.setDefaultBackgroundColorOverride", {});
await evaluate(`location.href = "http://localhost:1430/"; true`);
ws.close();
process.exit(0);
