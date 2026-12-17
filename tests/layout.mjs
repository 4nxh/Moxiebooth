import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e);
  console.error(e);
});
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 200));
});
p.setDefaultTimeout(7500);
const press = (k) => p.keyboard.press(k),
  wait = (t) => p.waitForTimeout(t),
  shot = (name) => p.screenshot({ path: "previews/" + name + ".png" });
try {
  await p.addInitScript(() => localStorage.setItem("moxie.tour.v1", "done"));
  await p.route("**/api/gallery", (r) => r.fulfill({ json: [] }));
  await p.route("**/enhance", (r) => r.abort());
  await p.goto("http://127.0.0.1:8769/?demo");
  await p.waitForSelector("header", { timeout: 16000 });
  await wait(850);
  async function checkFit() {
    const frame = await p.locator(".camera-case").boundingBox();
    const { width, height } = p.viewportSize();
    assert.equal(frame.width, width);
    assert(frame.height >= height * 0.94);
    for (const control of await p
      .locator(".body > button, .rocker button, .dial button, .lcd")
      .all()) {
      const r = await control.boundingBox();
      assert(
        r.x >= 0 &&
          r.y >= 0 &&
          r.x + r.width <= width &&
          r.y + r.height <= height,
      );
    }
  }
  await checkFit();
  const pose = () =>
    p.locator(".body").evaluate((el) => getComputedStyle(el).transform);
  assert.equal(await pose(), "none");
  await shot("front");
  const grip = await p.locator(".grip").boundingBox();
  await p.mouse.move(grip.x + 10, grip.y + 10);
  await p.mouse.down();
  await p.mouse.move(grip.x - 230, grip.y + 120, { steps: 5 });
  await wait(230);
  assert.equal(await pose(), "none");
  await p.mouse.up();
  await wait(500);
  await p.locator(".right").click();
  assert.equal(await p.innerText("#effect-name"), "Showa film");
  await press("d");
  await press("d");
  for (let i = 0; i < 16; i++) await press("ArrowRight");
  assert.equal(await p.innerText("#effect-name"), "Soap Bubbles");
  await press("d");
  await wait(250);
  await shot("bubbles");
  await press("b");
  await wait(800);
  await shot("more-effects");
  assert.equal(await p.locator(".grid button").count(), 9);
  await press("Enter");
  await press("b");
  await press("-");
  await press("ArrowRight");
  await press("-");
  await press("Enter");
  await p.locator(".strip-link").click();
  await wait(750);
  for (let i = 0; i < 3; i++) await press("ArrowRight");
  await wait(650);
  await shot("layouts");
  await p.evaluate(() => {
    const contact = document.createElement("div");
    contact.id = "samples";
    Object.assign(contact.style, {
      position: "fixed",
      inset: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
      background: "#252525",
      zIndex: 200,
    });
    document.body.append(contact);
    document.querySelectorAll(".rack canvas").forEach((c, i) => {
      if (i < 3) return;
      const x = document.createElement("canvas");
      x.width = c.width;
      x.height = c.height;
      x.getContext("2d").drawImage(c, 0, 0);
      contact.append(x);
    });
  });
  await shot("templates");
  await p.evaluate(() => document.getElementById("samples").remove());
  await p.locator(".select").click();
  assert((await p.innerText("footer")).includes("Cherry Chrome"));
  await p.setViewportSize({ width: 390, height: 844 });
  await checkFit();
  await wait(500);
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await pose(), "none");
  await shot("mobile-front");
  await press("s");
  await press("ArrowRight");
  await wait(500);
  await shot("mobile-layouts");
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
