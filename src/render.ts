import { faceState, prepareFaces, projectFaces, resetFaces, trackFaces } from "./faceTracker";
import { drawLens, lensNames, type LensName } from "./faceLenses";
import grades from "./grades.json";
import { adjusted, adjustCanvas } from "./adjustments";
import { VIDEO_FPS } from "./video60";
import { filter, decorate } from "./effects";
export const AR_START = 18 + grades.length;
export const isFaceLens = (fx: number) => fx === 7 || (fx >= AR_START && fx < AR_START + lensNames.length);
export { prepareFaces };
export const labels = [
  "Natural",
  "Showa film",
  "Cool Tokyo",
  "Sakura",
  "Purikura",
  "Mono",
  "VHS",
  "Cat ears",
  "Hearts",
  "Golden Hour",
  "Neon Tokyo",
  "Blueprint",
  "Fisheye",
  "Twin Mirror",
  "Pixel Pop",
  "Light Leak",
  "First Snow",
  "Soap Bubbles",
  ...grades.map((g) =>
    g.label === "Golden Hour" ? "Golden Hour II" : g.label,
  ),
  ...lensNames,
];
let quality = 1,
  epoch = 0,
  frames = 0;
export const video = document.createElement("video"),
  demo = new Image();
export const frame = document.createElement("canvas"),
  layer = document.createElement("canvas");
export let live = false;
let movieSize: { w: number; h: number } | undefined;
let stillConstraints: MediaTrackConstraints | undefined;

export async function setRecordingMode(enabled: boolean) {
  const track = (video.srcObject as MediaStream | null)?.getVideoTracks()[0];
  if (!enabled) {
    movieSize = undefined;
    if (track && stillConstraints) {
      try { await track.applyConstraints(stillConstraints); } catch { /* Keep the usable camera stream. */ }
    }
    stillConstraints = undefined;
    return;
  }
  if (track) {
    stillConstraints = track.getConstraints();
    const settings = track.getSettings();
    const portrait = (settings.height || video.videoHeight) > (settings.width || video.videoWidth);
    try {
      await track.applyConstraints({ ...stillConstraints,
        width: { ideal: portrait ? 720 : 1280, max: portrait ? 720 : 1280 },
        height: { ideal: portrait ? 1280 : 720, max: portrait ? 1280 : 720 },
        frameRate: { ideal: VIDEO_FPS, max: VIDEO_FPS },
      });
    } catch { /* Some cameras cannot change resolution while open. */
      try { await track.applyConstraints({ ...stillConstraints, frameRate: { ideal: VIDEO_FPS } }); } catch {}
    }
  }
  const settings = track?.getSettings();
  const w = settings?.width || video.videoWidth || demo.naturalWidth || 1280;
  const h = settings?.height || video.videoHeight || demo.naturalHeight || 720;
  const scale = Math.min(1, 1280 / Math.max(w, h), Math.sqrt(921600 / (w * h)));
  movieSize = { w: Math.max(2, Math.floor(w * scale / 2) * 2), h: Math.max(2, Math.floor(h * scale / 2) * 2) };
  quality = 1; epoch = 0; frames = 0;
}

export type CameraFacing = "user" | "environment";
export let cameraFacing: CameraFacing = "user";
export const mobileCamera = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform));
export const demoMode = new URLSearchParams(location.search).has("demo");

function stopCamera() {
  resetFaces();
  live = false;
  video.pause();
  const old = video.srcObject as MediaStream | null;
  video.srcObject = null;
  old?.getTracks().forEach((track) => track.stop());
}

async function openCamera(facing: CameraFacing, exact: boolean, deviceId?: string) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      width: { ideal: 7680 },
      height: { ideal: 4320 },
      frameRate: { ideal: VIDEO_FPS },
      ...(deviceId ? { deviceId: { exact: deviceId } } : mobileCamera || exact
        ? { facingMode: exact ? { exact: facing } : { ideal: facing } } : {}),
    },
  });
  try {
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    const actual = stream.getVideoTracks()[0]?.getSettings().facingMode;
    if (exact && actual && actual !== facing) throw Error("Requested camera unavailable");
    cameraFacing = actual === "environment" ? "environment" : actual === "user" ? "user" : facing;
    live = true;
    quality = 1;
    epoch = 0;
    frames = 0;
  } catch (error) {
    stopCamera();
    throw error;
  }
}

export async function start() {
  demo.src = "/demo.png";
  await demo.decode();
  if (demoMode) return;
  await openCamera("user", false);
}

export async function switchCamera() {
  if (!mobileCamera || demoMode) throw Error("Camera switching unavailable");
  const previous = cameraFacing;
  const previousId = (video.srcObject as MediaStream | null)?.getVideoTracks()[0]?.getSettings().deviceId;
  const next: CameraFacing = previous === "user" ? "environment" : "user";
  // iOS and some Android devices can open only one physical camera at a time.
  stopCamera();
  try {
    await openCamera(next, true);
  } catch (error) {
    try {
      if (previousId) {
        try { await openCamera(previous, true, previousId); }
        catch { await openCamera(previous, true); }
      } else await openCamera(previous, true);
    } catch {
      // Leave the demo feed visible if camera access itself was lost.
      stopCamera();
    }
    throw error;
  }
  return cameraFacing;
}
export function paint(
  canvas: HTMLCanvasElement,
  fx: number,
  zoom: number,
  mirror: boolean,
  date: string,
  full = false,
  small = false,
  stripFrame?: HTMLCanvasElement,
) {
  const src = live ? video : demo,
    w = (live ? video.videoWidth : demo.naturalWidth) || demo.naturalWidth,
    h = (live ? video.videoHeight : demo.naturalHeight) || demo.naturalHeight;
  const now = performance.now();
  if (!full && !small) {
    frames++;
    if (now - epoch > 1500) {
      if (now - epoch < 1750 && frames < (movieSize ? 72 : 36))
        quality = Math.max(0.5, quality - 0.25);
      epoch = now;
      frames = 0;
    }
  }
  const W = full ? w : small ? 320 : movieSize?.w ?? 1280,
    H = full ? h : small ? Math.round((W * h) / w / 2) * 2 : movieSize?.h ?? Math.round((W * h) / w / 2) * 2;
  for (const c of [canvas, frame, layer]) {
    if (c.width !== W) c.width = W;
    if (c.height !== H) c.height = H;
  }
  const c = frame.getContext("2d")!;
  const scale = full || small ? 1 : quality;
  const lens = isFaceLens(fx);
  const colorEffect = lens ? 0 : fx;
  const filtered = colorEffect === 0 && !adjusted() ? null : filter(
    src,
    Math.round(W * scale),
    Math.round(H * scale),
    colorEffect,
    mirror === live,
    zoom,
  );
  if (filtered) c.drawImage(filtered, 0, 0, W, H);
  else {
    c.save();
    if (mirror === live) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    c.drawImage(
      src,
      (w - w / zoom) / 2,
      (h - h / zoom) / 2,
      w / zoom,
      h / zoom,
      0,
      0,
      W,
      H,
    );
    c.restore();
    adjustCanvas(c);
  }
  const l = layer.getContext("2d")!;
  l.clearRect(0, 0, W, H);
  decorate(l, colorEffect, now);
  if (lens) {
    const tracked = trackFaces(src, now, full);
    const points = projectFaces(tracked, W, H, zoom, mirror === live);
    const name: LensName = fx === 7 ? "Cat ears" : lensNames[fx - AR_START];
    drawLens(c, l, points, name, now);
    if (canvas.id === "view") {
      const state = faceState();
      canvas.dataset.lensState = state;
      canvas.dataset.faceCount = String(points.length);
      const status = document.getElementById("lens-status");
      const text = state === "error" ? "Lens unavailable · Try reloading" :
        state !== "ready" ? "Loading face lenses…" :
        points.length ? "" : "Position your face in the frame";
      if (status && status.textContent !== text) status.textContent = text;
    }
  } else if (canvas.id === "view") {
    delete canvas.dataset.lensState;
    delete canvas.dataset.faceCount;
  }
  if (stripFrame) {
    stripFrame.width = W;
    stripFrame.height = H;
    const print = stripFrame.getContext("2d")!;
    print.drawImage(frame, 0, 0);
    print.drawImage(layer, 0, 0);
  }
  l.font = W * 0.035 + "px DotGothic16";
  l.fillStyle = "#ffb258";
  l.textAlign = "right";
  l.fillText(date, W * 0.96, H * 0.94);
  const out = canvas.getContext("2d")!;
  out.drawImage(frame, 0, 0);
  out.drawImage(layer, 0, 0);
}
