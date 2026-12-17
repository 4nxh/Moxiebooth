import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1160, height: 800 } });
  const key = (k) => p.keyboard.press(k),
    click = (name) =>
      p.getByRole("button", { name, exact: true }).click({ timeout: 2000 });
  const guide = p.locator(".tutorial");
  p.setDefaultTimeout(12000);
  await p.goto((process.env.BOOTH || "http://127.0.0.1:8769/") + "?demo");
  await p.waitForSelector('#boot-screen[data-phase="logo"]', { timeout: 8000 });
  await p.waitForSelector('#boot-screen[data-phase="dissolve"]');
  assert.equal(await p.locator("#gift h1").textContent(), "For my love");
  assert.equal(await p.locator("#gift p").textContent(), "Every little moment with you is my favourite.");
  await p.waitForSelector("#boot-screen[hidden]", { state: "attached" });
  await guide.waitFor();
  await p.waitForTimeout(800);
  await p.screenshot({ path: "previews/tutorial.png" });
  async function replay() {
    await key("m");
    await key("ArrowUp");
    await key("Enter");
    await guide.waitFor();
  }
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < i; j++) await click("Next");
    assert((await guide.innerText()).includes(i + 1 + " / 7"));
    assert(await p.locator(".guided").count());
    await click("Skip");
    assert.equal(await guide.count(), 0);
    await replay();
  }
  await click("Next");
  await click("Back");
  await p.setViewportSize({ width: 390, height: 800 });
  for (let i = 0; i < 7; i++) {
    assert(await guide.evaluate((g) => g.scrollHeight <= g.clientHeight + 1));
    await click(i === 6 ? "Finish" : "Next");
  }
  await p.reload();
  await p.waitForSelector("header");
  assert.equal(await guide.count(), 0);
  await replay();
  await key("Escape");
  assert.equal(await guide.count(), 0);
  console.log("Tutorial passed");
} finally {
  await browser.close();
}
