import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

// Static-only check: no FastAPI server, so captures must save in IndexedDB
// and still be in playback after a reload. Run `npm run build` first.
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};
const server = createServer(async (req, res) => {
  const pathname = req.url.split("?")[0];
  const path =
    pathname === "/" ? "dist/index.html" : normalize(join("dist", pathname));
  try {
    const body = await readFile(path);
    res.writeHead(200, {
      "content-type": types[extname(path)] || "application/octet-stream",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve) => server.listen(8899, "127.0.0.1", resolve));

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: process.env.BROWSER || "msedge" }),
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--enable-unsafe-swiftshader",
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const context = await browser.newContext({
  viewport: { width: 1160, height: 800 },
  acceptDownloads: true,
});
const p = await context.newPage();
const errors = [];
const apiRequests = [];
p.on("request", (request) => {
  if (/^\/(api(?:\/|$)|enhance$)/.test(new URL(request.url()).pathname)) apiRequests.push(request.url());
});
p.on("pageerror", (e) => errors.push(e));
await p.addInitScript(() => localStorage.setItem("moxie.tour.v1", "done"));
const stored = () =>
  p.evaluate(
    async () =>
      await new Promise((resolve, reject) => {
        const req = indexedDB.open("moxiebooth", 1);
        req.onsuccess = () => {
          const get = req.result
            .transaction("shots")
            .objectStore("shots")
            .getAll();
          get.onsuccess = () =>
            resolve(
              get.result.map((s) => ({
                id: s.id,
                size: s.blob.size,
                type: s.blob.type,
              })),
            );
          get.onerror = () => reject(get.error);
        };
        req.onerror = () => reject(req.error);
      }),
  );
try {
  await p.goto("http://moxie.localhost:8899/?demo", {
    waitUntil: "domcontentloaded",
  });
  await p.waitForSelector("header", { timeout: 15000 });

  // Desktop control bank affects the actual rendered image, and flash is opt-in.
  const bank = p.locator(".desktop-adjustments");
  await bank.waitFor({state:"visible"});
  assert.equal(await bank.getByRole("button",{name:"Screen flash"}).getAttribute("aria-pressed"),"false");
  const brightness = () => p.locator("#view").evaluate(canvas => {
    const c = canvas.getContext("2d");
    const pixels = c.getImageData(Math.floor(canvas.width*.4),Math.floor(canvas.height*.4),20,20).data;
    let sum = 0; for(let i=0;i<pixels.length;i+=4) sum += pixels[i]+pixels[i+1]+pixels[i+2]; return sum;
  });
  const baseline = await brightness();
  await bank.getByRole("button",{name:"Exposure up"}).click();
  await p.waitForTimeout(250);
  assert.ok(await brightness() > baseline);
  await bank.getByRole("button",{name:"Exposure down"}).click();
  await bank.getByRole("button",{name:"Tint",exact:true}).click();
  await bank.getByRole("slider",{name:"Tint amount"}).fill("50");
  await bank.getByRole("button",{name:"RESET"}).click();
  await bank.getByRole("button",{name:"Tint",exact:true}).click();
  await bank.getByRole("button",{name:"Warmth",exact:true}).click();
  await bank.getByRole("slider",{name:"Warmth amount"}).fill("50");
  await bank.getByRole("button",{name:"RESET"}).click();
  await bank.getByRole("button",{name:"Warmth",exact:true}).click();
  await bank.getByRole("button",{name:"Screen flash"}).click();
  assert.equal(await bank.getByRole("button",{name:"Screen flash"}).getAttribute("aria-pressed"),"true");
  // Held zoom advances at a constant rate, stops on release, and clamps at 1×/5×.
  const readZoom = async () => parseFloat(await p.locator("#zoom-readout").textContent());
  await p.locator("#zoom-readout").waitFor();
  assert.equal(await readZoom(), 1);
  const tele = await p.locator(".rocker .tele").boundingBox();
  assert.ok(tele);
  await p.mouse.move(tele.x + tele.width / 2, tele.y + tele.height / 2);
  await p.mouse.down();
  await p.waitForFunction(() => parseFloat(document.querySelector("#zoom-readout").textContent) >= 2);
  assert.ok(await readZoom() < 5);
  await p.waitForFunction(() => document.querySelector("#zoom-readout").textContent === "5.0×", null, { timeout: 6000 });
  await p.mouse.up();
  await p.keyboard.down("-");
  await p.waitForFunction(() => parseFloat(document.querySelector("#zoom-readout").textContent) <= 4);
  await p.keyboard.up("-");
  const stopped = await readZoom();
  await p.waitForTimeout(350);
  assert.equal(await readZoom(), stopped);
  await p.keyboard.down("-");
  await p.waitForFunction(() => document.querySelector("#zoom-readout").textContent === "1.0×", null, { timeout: 6000 });
  await p.keyboard.up("-");
  await p.keyboard.down("=");
  await p.waitForFunction(() => parseFloat(document.querySelector("#zoom-readout").textContent) >= 1.5);
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  const blurred = await readZoom();
  await p.waitForTimeout(350);
  assert.equal(await readZoom(), blurred);
  await p.keyboard.up("=");
  await p.keyboard.down("-");
  await p.waitForFunction(() => document.querySelector("#zoom-readout").textContent === "1.0×", null, { timeout: 6000 });
  await p.keyboard.up("-");

  // Check the AR page and real model load using the bundled demo photograph.
  await p.keyboard.press("a");
  assert.equal(await p.locator(".grid button").count(), 9);
  await p.getByRole("button", { name: "Puppy", exact: true }).click();
  await p.waitForFunction(() => document.querySelector("#view").dataset.lensState === "ready", null, { timeout: 60000 });
  await p.waitForFunction(() => Number(document.querySelector("#view").dataset.faceCount) >= 1, null, { timeout: 15000 });
  await p.keyboard.press("a");
  await p.locator(".ar-key").click();
  await p.keyboard.press("Enter");
  await p.keyboard.press("Space");
  await p.locator("#screen-flash").waitFor({state:"visible",timeout:10000});
  assert.equal(await p.locator("#count").textContent(),"");
  assert.equal(await p.locator("#screen-flash").evaluate(el => getComputedStyle(el).backgroundColor),"rgb(255, 255, 255)");
  await p.locator("#screen-flash").waitFor({state:"hidden"});
  await p.waitForSelector("#hud img[src^='blob:']", { timeout: 15000 });
  assert.equal((await stored()).length, 1);
  await p.waitForTimeout(3000);
  await p.keyboard.press("p");
  await p.waitForSelector("#hud img[src^='blob:']", { timeout: 10000 });
  await p.keyboard.press("q");
  await p.waitForSelector(".exporter", { timeout: 10000 });
  await p.waitForFunction(
    () => document.querySelector(".summary")?.textContent !== "Preparing…",
    null,
    { timeout: 10000 },
  );
  assert.notEqual(
    await p.locator(".summary").textContent(),
    "Image unavailable. Try another photo.",
  );
  await p.waitForSelector(".exporter .get[href^='blob:']", { timeout: 10000 });
  assert.equal(await p.locator(".showQR").isDisabled(), false); // hosted QR is opt-in
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.locator(".exporter .get").click(),
  ]);
  assert.match(download.suggestedFilename(), /^Moxie-local-.*\.jpg$/);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(400);
  await p.keyboard.press("p");
  await p.waitForTimeout(400);
  await p.keyboard.press("c");
  await p.waitForTimeout(400);
  await p.keyboard.press("Space");
  await p.waitForSelector("#rec:not(:empty)", { timeout: 10000 });
  await p.waitForTimeout(1800);
  await p.keyboard.press("Space");
  await p.waitForSelector("#hud video[src^='blob:']", { timeout: 120000 });
  assert.equal((await stored()).length, 2);
  const [videoDownload] = await Promise.all([
    p.waitForEvent("download"), p.locator("#hud .download").click(),
  ]);
  assert.match(videoDownload.suggestedFilename(), /\.(mp4|webm)$/);

  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector("header", { timeout: 15000 });
  await p.keyboard.press("p");
  await p.waitForSelector("#hud video[src^='blob:']", { timeout: 10000 });
  await p.keyboard.press("ArrowRight");
  await p.waitForSelector("#hud img[src^='blob:']", { timeout: 10000 });
  await p.keyboard.press("Delete");
  await p.keyboard.press("Enter");
  await p.waitForSelector("#hud video[src^='blob:']");
  assert.equal((await stored()).length, 1);
  assert.equal(apiRequests.length, 0, "Hosted mode must not call the local API");
  assert.equal(errors.length, 0);
  console.log("Browser saving photo, video, export and reload passed");
  assert.equal(await p.locator(".flip-camera").count(), 0, "Desktop must not show camera flip");

// Exercise actual camera switching with a simulated mobile device.
// The test wraps the fake Chromium stream to report the requested facing mode.
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  userAgent: "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36",
});
try {
  const page = await mobile.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error));
  await page.addInitScript(() => {
    localStorage.setItem("moxie.tour.v1", "done");
    window.cameraRequests = [];
    window.cameraTracks = [];
    const native = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async constraints => {
      if (!constraints.video) return native(constraints);
      const { facingMode, deviceId, ...video } = constraints.video;
      const facing = facingMode?.exact || facingMode?.ideal || "user";
      window.cameraRequests.push(facing);
      if (window.rejectRear && facing === "environment") throw new DOMException("No rear camera", "OverconstrainedError");
      const stream = await native({ ...constraints, video });
      for (const track of stream.getVideoTracks()) {
        const settings = track.getSettings.bind(track);
        track.getSettings = () => ({ ...settings(), facingMode: facing });
        window.cameraTracks.push(track);
      }
      return stream;
    };
  });
  await page.goto("http://moxie.localhost:8899/");
  assert.equal(await page.locator(".desktop-adjustments").count(),0);
  const flip = page.locator(".flip-camera");
  await flip.waitFor({ state: "visible", timeout: 15000 });
  await page.waitForFunction(() => !document.querySelector(".flip-camera").disabled, null, { timeout: 15000 });
  assert.equal(await flip.getAttribute("aria-pressed"), "false");
  await flip.click();
  await page.waitForFunction(() => {
    const b = document.querySelector(".flip-camera");
    return !b.disabled && b.getAttribute("aria-pressed") === "true";
  }, null, { timeout: 15000 });
  assert.equal(await page.evaluate(() => window.cameraTracks[0].readyState), "ended");
  await flip.click();
  await page.waitForFunction(() => {
    const b = document.querySelector(".flip-camera");
    return !b.disabled && b.getAttribute("aria-pressed") === "false";
  }, null, { timeout: 15000 });
  assert.deepEqual(await page.evaluate(() => window.cameraRequests.slice(0,3)), ["user","environment","user"]);
  // An absent rear camera must restore the previous camera without reporting success.
  await page.evaluate(() => { window.rejectRear = true; });
  await flip.click();
  await page.waitForFunction(() => !document.querySelector(".flip-camera").disabled, null, { timeout: 15000 });
  assert.equal(await flip.getAttribute("aria-pressed"), "false");
  assert.match(await page.locator("#notice").textContent(), /restored/);
  assert.equal(errors.length, 0);
  console.log("Mobile front/rear camera switching and recovery passed");
} finally { await mobile.close(); }


} finally {
  await browser.close();
  server.close();
}
