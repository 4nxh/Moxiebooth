import { cp, mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
const path = "public/face.task";
const expected = JSON.parse(await readFile("hashes.json", "utf8"))["face.task"];
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
await mkdir("public", { recursive: true });
await cp("node_modules/@mediapipe/tasks-vision/wasm", "public/wasm", { recursive: true });
let existing;
try { existing = await readFile(path); } catch (error) { if (error.code !== "ENOENT") throw error; }
if (!existing || digest(existing) !== expected) {
  const response = await fetch("https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task", { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw Error("Face model download failed: " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (digest(bytes) !== expected) throw Error("Face model checksum mismatch");
  await writeFile("public/face.part", bytes);
  await rename("public/face.part", path);
}
console.log("Face lens runtime and verified model ready");
