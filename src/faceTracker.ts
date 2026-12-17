import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";

export type Point = { x: number; y: number };
type Face = NormalizedLandmark[];
type State = "idle" | "loading" | "ready" | "error";
let detector: FaceLandmarker | undefined;
let state: State = "idle";
let faces: Face[] = [];
let last = -Infinity, interval = 80, stamp = 0;
const input = document.createElement("canvas");
const ctx = input.getContext("2d")!;
export function faceState() { return state; }

export function prepareFaces() {
  if (state !== "idle") return;
  state = "loading";
  void (async () => {
    try {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks("/wasm");
      detector = await FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: "/face.task", delegate: "CPU" },
        runningMode: "VIDEO", numFaces: 2,
        minFaceDetectionConfidence: 0.5, minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      state = "ready";
    } catch (error) {
      console.warn("Face lenses could not load", error);
      state = "error";
    }
  })();
}
export function resetFaces() {
  faces = [];
  last = -Infinity;
}
function smooth(next: Face[]) {
  const remaining = [...faces];
  return next.map(face => {
    const center = face[1];
    let best = -1, distance = 0.18;
    remaining.forEach((old, i) => {
      const d = Math.hypot(old[1].x - center.x, old[1].y - center.y);
      if (d < distance) { best = i; distance = d; }
    });
    if (best < 0) return face;
    const old = remaining.splice(best, 1)[0];
    const alpha = distance > 0.045 ? 0.85 : 0.65;
    return face.map((p, i) => ({ ...p,
      x: old[i].x + (p.x - old[i].x) * alpha,
      y: old[i].y + (p.y - old[i].y) * alpha,
      z: p.z,
    }));
  });
}
export function trackFaces(source: HTMLVideoElement | HTMLImageElement, now: number, force = false) {
  prepareFaces();
  if (!detector || state !== "ready") return [];
  if (now - last > 1000) faces = [];
  if (!force && now - last < interval) return faces;
  const w = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const h = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!w || !h) return [];
  const scale = Math.min(1, 480 / Math.max(w, h));
  input.width = Math.max(1, Math.round(w * scale));
  input.height = Math.max(1, Math.round(h * scale));
  const started = performance.now();
  try {
    ctx.drawImage(source, 0, 0, input.width, input.height);
    stamp = Math.max(stamp + 0.01, now);
    const result = detector.detectForVideo(input, stamp);
    const next = result.faceLandmarks.filter(face => face.length >= 468);
    faces = force ? next : smooth(next);
    last = now;
    // Reduce inference frequency on slower devices; rendering remains independent.
    interval = Math.max(66, Math.min(220, (performance.now() - started) * 2.5));
  } catch (error) {
    console.warn("Face tracking stopped", error);
    faces = [];
    state = "error";
    try { detector.close(); } catch {}
    detector = undefined;
  }
  return faces;
}
export function projectFaces(faces: Face[], w: number, h: number, zoom: number, mirror: boolean): Point[][] {
  return faces.map(face => face.map(p => ({
    x: (0.5 + (p.x - 0.5) * zoom * (mirror ? -1 : 1)) * w,
    y: (0.5 + (p.y - 0.5) * zoom) * h,
  })));
}
