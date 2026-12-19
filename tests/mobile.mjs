import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["scripts/mobile.mjs"], {
  env: { ...process.env, MOBILE_HOST: "127.0.0.1", MOBILE_PORT: "3120" },
  stdio: ["ignore", "pipe", "inherit"],
});
const started = new Promise((resolve) =>
  server.stdout.on("data", (data) => {
    if (data.toString().includes("AstraTracker mobile:")) resolve();
  }),
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const p = await context.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => console.log("pageerror", e.message));
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 200));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.url(), r.status());
  });
  await started;
  await p.goto("http://127.0.0.1:3120");
  await p.waitForSelector(".listenPlay");
  assert.equal(await p.locator("h1").innerText(), "Sweet Dreams");
  console.log(await p.locator(".now").innerText());
  await p.locator(".listenPlay").click();
  await p.waitForFunction(
    () => document.querySelector("audio")?.currentTime > 0.15,
  );
  console.log(
    "native playback",
    await p.evaluate(() => [
      document.querySelector("audio").duration,
      navigator.mediaSession.metadata?.title,
      navigator.mediaSession.playbackState,
    ]),
  );
  await p.getByLabel("Next track", { exact: true }).click();
  await p.waitForFunction(() =>
    document.querySelector("h1")?.innerText.includes("Aryx"),
  );
  await p.waitForFunction(
    () => document.querySelector("audio")?.currentTime > 0.1,
  );
  console.log("next", await p.locator("h1").innerText());
  console.log(
    "sw",
    await p.evaluate(async () => [
      !!navigator.serviceWorker.controller,
      await caches.keys(),
    ]),
  );
  await context.setOffline(true);
  await p.reload();
  await p.waitForSelector(".listenPlay");
  await p.getByText("Offline · 2").click();
  assert.equal(await p.locator(".queue .song").count(), 2);
  await p
    .locator(".queue .song")
    .first()
    .getByRole("button", { name: "Play Aryx" })
    .click();
  await p.waitForFunction(
    () => document.querySelector("audio")?.currentTime > 0.15,
  );
  console.log("offline audio", await p.locator("h1").innerText());
  await p.locator(".viewSwitch").click();
  await p.waitForSelector(".grid");
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
  console.log(
    "editor",
    await p.locator("h1").innerText(),
    await p.evaluate(() => document.body.scrollWidth),
  );
} finally {
  await browser.close();
  server.kill();
}
