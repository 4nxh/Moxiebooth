import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.BROWSER || "msedge",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--enable-unsafe-swiftshader",
  ],
});
const p = await browser.newPage({ viewport: { width: 1160, height: 800 } });
const errors = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e);
});
const press = (k) => p.keyboard.press(k),
  wait = (t) => p.waitForTimeout(t),
  shot = (name) => p.screenshot({ path: "previews/" + name + ".png" });
try {
  assert.equal(
    await (await p.request.get("http://127.0.0.1:8769/api/testing")).text(),
    "true",
  );
  await p.goto("http://127.0.0.1:8769/?demo", {
    waitUntil: "domcontentloaded",
  });
  await p.waitForSelector(".ok", { timeout: 6000 });
  await wait(2700);
  await shot("opening");
  await p.waitForSelector("header", { timeout: 15000 });
  await p.getByRole("button", { name: "Skip" }).click();
  await wait(600);
  await shot("camera");
  await press("b");
  await wait(3200);
  await shot("effects");
  await press("ArrowUp");
  await press("ArrowRight");
  await press("Enter");
  await wait(850);
  await shot("cat");
  await press("m");
  await press("Enter");
  await press("m");
  await p.keyboard.down("Space");
  assert(await p.locator(".shutter.held").count());
  await p.keyboard.up("Space");
  for (const button of await p.locator("button").all())
    assert(await button.isVisible());
  await wait(500);
  await p.waitForSelector("#hud img", { timeout: 4000 });
  await wait(2500);
  await press("p");
  await p.waitForFunction(
    () => document.querySelector("header")?.textContent.includes("Enhanced"),
    null,
    { timeout: 180000 },
  );
  await p.keyboard.down("Enter");
  await p.waitForSelector('header:has-text("Original")');
  await p.keyboard.up("Enter");
  await wait(650);
  await shot("compare");
  await press("-");
  await press("Enter");
  await press("Delete");
  await press("Enter");
  await wait(350);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}

