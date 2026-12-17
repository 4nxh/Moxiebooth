import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1280, height: 840 } });
const key = (k) => p.keyboard.press(k);
const base = "http://127.0.0.1:8769";
const sha = (x) => createHash("sha256").update(x).digest("hex");
p.setDefaultTimeout(14000);
const errors = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e);
});
try {
  assert.equal(
    await (await p.request.get(base + "/api/testing")).text(),
    "true",
  );
  const list = await (await p.request.get(base + "/api/gallery")).json();
  const idx = list.findIndex((s) => s.frames?.length === 4);
  assert(idx >= 0, "Run strip test first");
  await p.addInitScript(() => localStorage.setItem("moxie.tour.v1", "done"));
  await p.goto(base + "/?demo");
  await p.waitForSelector("footer");
  await key("p");
  for (let i = 0; i < idx; i++) await key("ArrowRight");
  await p.locator(".download").click();
  await p.waitForSelector(".get[href]");
  assert.equal(await p.locator(".kind option").count(), 7);
  await p.screenshot({ path: "previews/export.png" });
  const save = async () => {
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.locator(".get[href]").click(),
    ]);
    return readFile(await file.path());
  };
  const jpg = await save();
  assert.equal(
    sha(jpg),
    sha(
      await (await p.request.get(base + "/api/media/" + list[idx].id)).body(),
    ),
  );
  await p.selectOption(".kind", "pose0");
  await p.selectOption(".source", "original");
  await p.selectOption(".format", "png");
  const png = await save();
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  await p.locator(".showQR").click();
  await p.waitForSelector(".qr-panel canvas");
  await p.waitForFunction(() =>
    document.querySelector(".expiry").textContent.includes("closes"),
  );
  await p.locator(".qr-panel canvas").screenshot({ path: "tests/qr.png" });
  const url = execFileSync(
    process.platform === "win32"
      ? ".envcam/Scripts/python.exe"
      : ".envcam/bin/python",
    [
      "-c",
      'import cv2; print(cv2.QRCodeDetector().detectAndDecode(cv2.imread("tests/qr.png"))[0])',
    ],
    { encoding: "utf8" },
  ).trim();
  assert(url.startsWith("http://"), "QR failed to decode");
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.equal(sha(Buffer.from(await response.arrayBuffer())), sha(png));
  assert.equal((await fetch(new URL("/api/gallery", url))).status, 404);
  await p.locator(".qr-panel button").click();
  await p.waitForTimeout(500);
  const status = await fetch(url)
    .then((r) => r.status)
    .catch(() => 0);
  assert.notEqual(status, 200);
  await p.selectOption(".kind", "poses");
  await p.selectOption(".paper", "9");
  await p.selectOption(".format", "jpg");
  await p.waitForSelector(".get[href]");
  assert((await save()).length > 10000);
  assert.equal(errors.length, 0);
  console.log(
    "Print JPEG, pose PNG, QR scan, byte comparison, gallery isolation, revocation and restyled strip passed",
  );
} finally {
  await b.close();
}
