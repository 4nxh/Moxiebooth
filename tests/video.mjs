import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { Input, ALL_FORMATS, BlobSource, EncodedPacketSink } from "mediabunny";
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
  await p.waitForSelector("#hud video", { timeout: 120000 });
  const encoded = await p.locator("#hud video").evaluate(async v => {
    const blob = await (await fetch(v.src)).blob();
    return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(blob); });
  });
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(new Blob([Buffer.from(encoded.split(",")[1], "base64")])) });
  try {
    const track = await input.getPrimaryVideoTrack();
    assert(track && await input.getPrimaryAudioTrack(), "Video and microphone tracks must exist");
    const times = [];
    for await (const packet of new EncodedPacketSink(track).packets(undefined, undefined, { metadataOnly: true })) times.push(packet.timestamp);
    times.sort((a,b)=>a-b);
    assert(times.length > 60, "Expected over one second of 60 FPS video");
    assert(times.every((t,i) => Math.abs(t-times[0]-i/60) <= .002), "Expected constant 60 FPS timestamps");
  } finally { input.dispose(); }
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

