import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage();
const key = (k) => p.keyboard.press(k);
try {
  p.on("pageerror", console.error);
  p.on("console", (m) => console.log(m.text().slice(0, 150)));
  await p.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await p.goto("http://127.0.0.1:8769/");
  await p.waitForSelector("header");
  await p.getByRole("button", { name: "Skip" }).click();
  await key("c");
  await key("Space");
  await p.waitForTimeout(2000);
  console.log(await p.innerText("#lcd"));
  await key("Space");
  await p.waitForTimeout(1200);
  console.log(await p.innerText("#lcd"));
  await p.waitForSelector("video", { timeout: 3000 });
} finally {
  await browser.close();
}

