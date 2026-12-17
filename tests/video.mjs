import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--enable-unsafe-swiftshader",
  ],
});
const p = await browser.newPage({ viewport: { width: 1160, height: 800 } });
const key = (k) => p.keyboard.press(k);
try {
  p.on("pageerror", console.error);
  await p.goto("http://127.0.0.1:8769/", { waitUntil: "domcontentloaded" });
  await p.waitForSelector("header", { timeout: 15000 });
  await p.getByRole("button", { name: "Skip" }).click();
  await key("c");
  await key("ArrowLeft");
  await key("Space");
  await p.waitForSelector("#rec:not(:empty)", { timeout: 9000 });
  await p.waitForTimeout(2600);
  await p.screenshot({ path: "previews/movie.png" });
  await key("Space");
  await p.waitForSelector("#hud video", { timeout: 9000 });
  await key("Enter");
  await p.waitForTimeout(1200);
  const [t, w, a, url] = await p
    .locator("video")
    .evaluate((v) => [
      v.currentTime,
      v.videoWidth,
      v.webkitAudioDecodedByteCount,
      v.src,
    ]);
  console.log(t, w, a, url);
  assert(t > 0 && w > 0 && a > 0);
} finally {
  await browser.close();
}

