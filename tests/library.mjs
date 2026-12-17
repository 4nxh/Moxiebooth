import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import grades from "../src/grades.json" with { type: "json" };
import data from "../src/printData.json" with { type: "json" };
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1300, height: 840 } });
const errors = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e);
});
const key = (k) => p.keyboard.press(k),
  wait = (t) => p.waitForTimeout(t),
  shot = (n) => p.screenshot({ path: "previews/" + n + ".png" });
p.setDefaultTimeout(14000);
try {
  assert.equal(
    await (await p.request.get("http://127.0.0.1:8769/api/testing")).text(),
    "true",
  );
  await p.addInitScript(() => localStorage.setItem("moxie.tour.v1", "done"));
  await p.goto("http://127.0.0.1:8769/?demo");
  await p.waitForSelector("footer");
  await key("b");
  const names = [];
  for (let i = 0; i < 7; i++) {
    await wait(600);
    names.push(...(await p.locator(".grid button span").allTextContents()));
    assert(
      await p
        .locator(".grid canvas")
        .evaluateAll(
          (cs) =>
            cs.length === 9 &&
            cs.every(
              (c) =>
                c.width === 320 &&
                c.getContext("2d").getImageData(150, 80, 1, 1).data[3] === 255,
            ),
        ),
    );
    if (i === 3) await shot("grades");
    await key("=");
  }
  assert.deepEqual(
    names.slice(18, 54),
    grades.map((x) => (x.label === "Golden Hour" ? "Golden Hour II" : x.label)),
  );
  assert.deepEqual(names.slice(54), ["Puppy", "Bunny", "Coquette", "Sakura crown", "Retro shades", "Soft beauty", "Alien eyes", "Kiss marks", "Kawaii stars"]);
  await key("=");
  await key("=");
  await key("=");
  await key("Enter");
  await key("ArrowRight");
  console.log(await p.innerText("#effect-name"));
  await key("s");
  await p.getByText("Frame library").click();
  assert.equal(await p.innerText(".total"), "1 / 1266");
  await p.selectOption(".theme", { label: "Valentine" });
  await p.selectOption(".finish", { label: "Petal" });
  await p.fill(".search", "heart");
  await p.selectOption(".format", "1");
  await shot("library");
  await p.fill(".search", "");
  for (const [i, l] of data.layouts.entries()) {
    await p.selectOption(".format", String(i));
    const dims = await p
      .locator(".proof canvas")
      .evaluate((c) => [c.width, c.height]);
    assert(Math.abs(dims[0] / dims[1] - l.width / l.height) < 0.01);
  }
  await p.selectOption(".format", "3");
  await p.locator(".use").click();
  assert((await p.innerText("header")).includes("2 SHOT"));
  await key("Space");
  await p.waitForSelector("#hud img", { timeout: 70000 });
  await wait(450);
  assert.deepEqual(
    await p
      .locator("#hud img")
      .evaluate((i) => [i.naturalWidth, i.naturalHeight]),
    [1800, 1400],
  );
  await shot("pair");
  assert.equal(errors.length, 0);
  console.log(
    "63 filters, 1266 frame options, 10 layouts, two-shot print passed",
  );
} finally {
  await b.close();
}
