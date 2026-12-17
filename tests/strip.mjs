import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1160, height: 800 } });
const key = (k) => p.keyboard.press(k);
try {
  assert.equal(
    await (await p.request.get("http://127.0.0.1:8769/api/testing")).text(),
    "true",
  );
  await writeFile("tests/gallery/.count", "6");
  p.on("pageerror", console.error);
  await p.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await p.goto("http://127.0.0.1:8769/");
  await p.waitForSelector("header");
  await p.getByRole("button", { name: "Skip" }).click();
  assert((await p.innerText("#notice")).includes("Camera unavailable"));
  await key("m");
  await key("ArrowDown");
  await key("Enter");
  await p.screenshot({ path: "previews/settings.png" });
  await key("m");
  await key("s");
  await key("ArrowRight");
  await key("ArrowRight");
  await key("ArrowRight");
  await key("Enter");
  await key("Space");
  await p.waitForSelector("#hud img", { timeout: 60000 });
  await p.waitForTimeout(450);
  await p.screenshot({ path: "previews/print.png" });
  assert.equal(
    await p.locator("#hud img").evaluate((i) => i.naturalHeight),
    4000,
  );
  await p.waitForSelector("#gift:not([hidden])");
  await p.waitForTimeout(3100);
  await p.screenshot({ path: "previews/secret.png" });
  const config = await (
    await p.request.get("http://127.0.0.1:8769/api/config")
  ).json();
  assert((await p.innerText("#gift")).includes(config.TENTH_MESSAGE));
  await p.waitForSelector("#gift[hidden]", { state: "attached" });
  await p.waitForSelector("footer");
  await key("c");
  await key("Space");
  await p.waitForSelector("#rec:not(:empty)");
  assert((await p.innerText("#notice")).includes("Mic unavailable"));
  await p.waitForTimeout(2600);
  await key("Space");
  await p.waitForTimeout(900);
  console.log(await p.innerText("#lcd"));
  await p.waitForSelector("video");
} finally {
  await browser.close();
}
