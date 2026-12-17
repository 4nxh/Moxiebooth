import { VIDEO_FPS, lockVideo60 } from "./video60";
import { powerOn, dissolveBoot } from "./bootScreen";
import { adjustments, setColorAdjustment, type AdjustmentKey, type Adjustments } from "./adjustments";
import { paint, labels, start, frame, layer, live, video, switchCamera, cameraFacing, mobileCamera, demoMode, type CameraFacing, AR_START, isFaceLens, prepareFaces, setRecordingMode } from "./render";
import gift from "../config.json";
import { tone, setSound } from "./main";
import { paperNames, renderStrip } from "./strips";
import { openLibrary } from "./library";
import { drawPrint, layouts, type PrintChoice } from "./printLibrary";
let printChoice: PrintChoice | null = null;
let libraryKey: ((k: string) => void) | undefined;
const shotCount = () =>
  printChoice ? layouts[printChoice.layout].slotCount : 4;
function browseLibrary() {
  cancelZoom();
  mode = "library";
  message("");
  $("effect-name").textContent = "";
  const preview = document.createElement("canvas");
  paint(preview, fx, zoom, options[4], "");
  libraryKey = openLibrary(
    $("hud"),
    preview,
    printChoice,
    caption,
    stamp(),
    (choice) => {
      libraryKey = undefined;
      if (!choice) {
        change("papers");
        return;
      }
      printChoice = choice;
      options[1] = true;
      movie = false;
      change("live");
      message(choice.design.name + " · " + shotCount() + "×", 1500);
    },
  );
}
const $ = (id: string) => document.getElementById(id)!;
const wait = (n: number) => new Promise((r) => setTimeout(r, n));
const jpeg = (c: HTMLCanvasElement, type = "image/jpeg") =>
  new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject()), type, 0.97),
  );
import { savePanel, type Shot } from "./save";
import {
  browserMediaUrl,
  deleteBrowserShot,
  isBrowserShot,
  listBrowserShots,
  saveBrowserShot,
} from "./browserGallery";
let saveKey: ((k: string) => void) | undefined;
let pendingDedication = false;
function openSave() {
  const photo = shots[index];
  if (!photo?.id.endsWith(".jpg") || mode !== "play") return;
  mode = "save";
  saveKey = savePanel(
    $("hud"),
    photo,
    shots,
    paper,
    caption,
    stamp() || new Date().toLocaleDateString("sv-SE"),
    () => {
      saveKey = undefined;
      change("play");
      if (pendingDedication) {
        pendingDedication = false;
        void dedication(gift.TENTH_MESSAGE);
      }
    },
  );
}
const view = () => $("view") as HTMLCanvasElement;
let shots: Shot[] = [],
  index = 0,
  zoom = 1,
  mag = 1,
  fx = 0,
  disp = 0,
  row = 0,
  focus = false,
  busy = false,
  ready = false,
  flash = mobileCamera,
  movie = false;
let mode = "live",
  comparing = false,
  notice = 0;
let cancelled = false,
  stripActive = false;
const titles = [
  "Self timer",
  "4-shot strip",
  "Date stamp",
  "Sound",
  "Mirror",
  "Strip layout",
  "Caption",
  "Camera tutorial",
];
let paper = 0,
  caption = gift.STRIP_MESSAGE;
let draft = 0,
  guides = false,
  effectTimeout = 0;
const effectBase = () => Math.floor(fx / 9) * 9;
function announce() {
  const label = $("effect-name");
  label.textContent = labels[fx];
  clearTimeout(effectTimeout);
  effectTimeout = window.setTimeout(() => (label.textContent = ""), 1500);
}
function selectEffect(i: number) {
  fx = wrap(i, labels.length);
  if (isFaceLens(fx)) prepareFaces();
  hud();
  if (mode === "live") announce();
}
function showPapers(el: HTMLElement) {
  const preview = document.createElement("canvas");
  paint(preview, fx, zoom, options[4], "");
  el.innerHTML =
    '<div class="papers"><div class="paper-title"><button aria-label="Previous layout">◀</button><strong aria-live="polite"></strong><button aria-label="Next layout">▶</button></div><div class="rack"></div><button class="select">SET · Use strip</button></div>';
  el.querySelectorAll<HTMLButtonElement>(".paper-title button").forEach(
    (b, i) => (b.onclick = () => action(i ? "right" : "left", true)),
  );
  const rack = el.querySelector<HTMLElement>(".rack")!;
  const actions = document.createElement("div");
  actions.className = "paper-actions";
  const open = document.createElement("button");
  open.textContent = "Frame library";
  open.onclick = browseLibrary;
  actions.append(open, el.querySelector(".select")!);
  el.querySelector(".papers")!.append(actions);
  const date = stamp() || new Date().toLocaleDateString("sv-SE");
  paperNames.forEach((name, i) => {
    const b = document.createElement("button"),
      c = document.createElement("canvas");
    b.setAttribute("aria-label", name);
    b.onclick = () => {
      if (i === draft) action("ok", true);
      else {
        draft = i;
        positionPapers();
      }
    };
    b.append(c);
    rack.append(b);
    renderStrip(c, Array(4).fill(preview), i, caption, date, true).catch(() =>
      message("Frame unavailable"),
    );
  });
  el.querySelector<HTMLButtonElement>(".select")!.onclick = () =>
    action("ok", true);
  positionPapers();
}
function positionPapers() {
  const title = $("hud").querySelector(".papers strong")!;
  title.textContent =
    draft + 1 + " / " + paperNames.length + "　" + paperNames[draft];
  $("hud")
    .querySelectorAll<HTMLButtonElement>(".rack button")
    .forEach((button, i) => {
      const mid = Math.floor(paperNames.length / 2);
      const n = wrap(i - draft + mid, paperNames.length) - mid;
      button.hidden = Math.abs(n) > 2;
      button.style.setProperty("--n", String(n));
      button.style.setProperty("--distance", String(Math.abs(n)));
      button.setAttribute("aria-pressed", String(n === 0));
    });
}
const options = [true, false, true, true, true];
const stamp = () =>
  options[2]
    ? gift.SPECIAL_DATE ||
      new Date().toLocaleDateString("sv-SE").replaceAll("-", ".")
    : "";
const media = (id: string) => browserMediaUrl(id) || "/api/media/" + id;
const wrap = (n: number, len: number) => (n + len) % len;
function message(text: string, ms = 2300) {
  $("notice").textContent = text;
  clearTimeout(notice);
  notice = window.setTimeout(() => ($("notice").textContent = ""), ms);
}
// FastAPI is deliberately loopback-only. Hosted sites never upload captures.
const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
let serverAvailable: boolean | null = localHost ? null : false;
async function api(
  url: string,
  body?: FormData,
  method = body ? "POST" : "GET",
) {
  if (!localHost) throw Error("Local server not used on hosted sites");
  const res = await fetch(url, {
    method,
    headers: { "X-Moxie": "local" },
    body,
    signal: method === "GET" ? AbortSignal.timeout(5000) : undefined,
  });
  if (!res.ok) throw Error(`Local server: HTTP ${res.status}`);
  const result = await res.json();
  if (url === "/api/gallery" && !Array.isArray(result))
    throw Error("Invalid gallery response");
  return result;
}
async function saveCapture(
  url: string,
  form: FormData,
  blob: Blob,
  extension: "jpg" | "mp4" | "webm",
  frames: string[] | null = null,
  countPhoto = false,
) {
  if (serverAvailable !== false) {
    try {
      const saved = await api(url, form);
      if (!saved || typeof saved.id !== "string") throw Error("Invalid capture response");
      return saved;
    } catch (error) {
      console.warn("Local server save failed; using browser storage", error);
      serverAvailable = false;
    }
  }
  const saved = await saveBrowserShot(blob, extension, frames, countPhoto);
  message(saved.temporary
    ? "Storage unavailable · Download before closing this tab"
    : "Saved in this browser", saved.temporary ? 15000 : 3500);
  return saved;
}
const shotTime = (shot: Shot) =>
  shot.created ?? Number(shot.id.split(".")[0]) / 1_000_000;
async function refresh() {
  const current = shots[index];
  const [server, browser] = await Promise.allSettled([
    localHost ? api("/api/gallery") as Promise<Shot[]> : Promise.reject(Error("Hosted mode")),
    listBrowserShots(),
  ]);
  if (server.status === "rejected" && browser.status === "rejected")
    throw Error("Gallery unavailable");
  serverAvailable = server.status === "fulfilled";
  const byId = new Map<string, Shot>();
  if (browser.status === "fulfilled")
    browser.value.forEach((shot) => byId.set(shot.id, shot));
  if (server.status === "fulfilled")
    server.value.forEach((shot) => byId.set(shot.id, shot));
  const list = [...byId.values()].sort((a, b) => shotTime(b) - shotTime(a));
  if (
    list.some(
      (x) =>
        x.state === "failed" &&
        shots.find((s) => s.id === x.id)?.state === "pending",
    )
  )
    message("Enhancement failed · Original kept");
  shots = list;
  index = Math.max(
    0,
    shots.findIndex((x) => x.id === current?.id),
  );
  if (
    mode === "play" &&
    current?.id.endsWith(".jpg") &&
    current?.state !== shots[index]?.state
  )
    hud();
}
export type DesktopState = Adjustments & { enabled: boolean; flash: boolean; flashEnabled: boolean };
let updateDesktop: (state: DesktopState) => void = () => {};
const canAdjust = () => !mobileCamera && ready && !busy && !focus && mode === "live";
export function adjustCamera(key: AdjustmentKey, value: number) {
  if (!canAdjust()) return;
  setColorAdjustment(key, value);
  syncFlip();
}
export function toggleScreenFlash() {
  if (!canAdjust() || movie || recorder) return;
  flash = !flash;
  hud();
  message(flash ? "Screen flash ON" : "Screen flash OFF", 1200);
}
export type FlipState = { enabled: boolean; facing: CameraFacing; switching: boolean };
let updateFlip: (state: FlipState) => void = () => {};
let switchingCamera = false;
const mirrorPreferences: Record<CameraFacing, boolean> = { user: true, environment: false };
function syncFlip() {
  if (!mobileCamera) updateDesktop({ ...adjustments, enabled: canAdjust(), flash, flashEnabled: !movie && !recorder });
  if (mobileCamera) updateFlip({
    enabled: ready && !demoMode && mode === "live" && !busy && !recorder && !focus,
    facing: cameraFacing,
    switching: switchingCamera,
  });
}
export async function flipCamera() {
  if (!mobileCamera || demoMode || !ready || busy || recorder || focus || mode !== "live") return;
  mirrorPreferences[cameraFacing] = options[4];
  cancelZoom();
  switchingCamera = true;
  busy = true;
  syncFlip();
  message("Switching camera…", 10000);
  try {
    await switchCamera();
    options[4] = mirrorPreferences[cameraFacing];
    zoom = 1;
    message(cameraFacing === "environment" ? "Rear camera" : "Front camera");
  } catch (error) {
    console.warn("Camera switch failed", error);
    message(live ? "Other camera unavailable · Previous camera restored" : "Camera unavailable · Check permissions and retry", 6000);
  } finally {
    switchingCamera = false;
    busy = false;
    hud();
  }
}
// Use elapsed time, not key repeats or frame counts, for constant-speed zoom.
const MAX_ZOOM = 5;
const ZOOM_PER_SECOND = 1.25;
const TAP_ZOOM = 0.1;
type ZoomKey = "wide" | "tele";
let zoomHold: { key: ZoomKey; start: number; initial: number } | undefined;
const canZoom = () => ready && mode === "live" && !busy && !focus && !switchingCamera && !document.hidden;
const isZoomKey = (key: string): key is ZoomKey => key === "wide" || key === "tele";
export function cancelZoom(key?: string) {
  if (!key || zoomHold?.key === key) zoomHold = undefined;
}
function applyZoom(value: number) {
  const next = Math.max(1, Math.min(MAX_ZOOM, value));
  if (next === zoom) return false;
  zoom = next;
  const readout = document.getElementById("zoom-readout");
  const label = zoom.toFixed(1) + "×";
  if (readout && readout.textContent !== label) readout.textContent = label;
  return true;
}
function advanceZoom(now: number, release = false) {
  const hold = zoomHold;
  if (!hold) return false;
  if (!canZoom()) { cancelZoom(); return false; }
  const elapsed = Math.max(0, (now - hold.start) / 1000);
  const distance = Math.max(release ? TAP_ZOOM : 0, elapsed * ZOOM_PER_SECOND);
  const changed = applyZoom(hold.initial + (hold.key === "tele" ? 1 : -1) * distance);
  if (release || (zoom === MAX_ZOOM && hold.key === "tele") || (zoom === 1 && hold.key === "wide")) cancelZoom();
  return changed;
}

function hud() {
  syncFlip();
  const el = $("hud"),
    s = shots[index];
  el.innerHTML = "";
  if (mode === "papers") {
    showPapers(el);
    return;
  }
  if (mode === "effects") {
    el.innerHTML =
      '<div class="grid">' +
      labels
        .slice(effectBase(), effectBase() + 9)
        .map(
          (name, i) =>
            '<button class="' +
            (i === fx % 9 ? "selected" : "") +
            '"><canvas></canvas><span>' +
            name +
            "</span></button>",
        )
        .join("") +
      "</div>";
    const pager = document.createElement("button");
    pager.className = "page-key";
    pager.textContent =
      "W/T · " + (effectBase() / 9 + 1) + "/" + Math.ceil(labels.length / 9);
    pager.title = "Next effects page";
    pager.onclick = () => action("tele", true);
    el.append(pager);
    const ar = document.createElement("button");
    ar.className = "ar-key";
    ar.textContent = effectBase() === AR_START ? "FILM" : "AR LENSES";
    ar.title = effectBase() === AR_START ? "Return to color effects" : "Open face-tracked AR lenses";
    ar.onclick = () => { fx = effectBase() === AR_START ? 0 : AR_START; hud(); };
    el.append(ar);
    el.querySelectorAll<HTMLButtonElement>(".grid button").forEach(
      (b, i) =>
        (b.onclick = () => {
          fx = effectBase() + i;
          if (isFaceLens(fx)) prepareFaces();
          change("live");
          announce();
        }),
    );
  } else if (mode === "menu") {
    el.innerHTML =
      "<section>MENU　設定<hr>" +
      titles
        .map(
          (t, i) =>
            '<div class="' +
            (row === i ? "chosen" : "") +
            '">' +
            t +
            "<span>" +
            (i >= 6
              ? "SET"
              : i === 5
                ? printChoice
                  ? layouts[printChoice.layout].label
                  : paperNames[paper]
                : options[i]
                  ? i
                    ? "ON"
                    : "3s"
                  : "OFF") +
            "</span></div>",
        )
        .join("") +
      "</section>";
    el.querySelectorAll<HTMLElement>("section div").forEach((entry, i) => {
      entry.style.cursor = "pointer";
      entry.onclick = () => {
        if (!entry.querySelector("input")) {
          row = i;
          action("ok", true);
        }
      };
    });
  } else if (mode === "grid") {
    const page = Math.floor(index / 9) * 9;
    el.innerHTML =
      '<div class="grid">' +
      shots
        .slice(page, page + 9)
        .map(
          (s, i) =>
            '<div class="' +
            (page + i === index ? "selected" : "") +
            '">' +
            (s.id.endsWith("jpg")
              ? '<img src="' + media(s.enhanced || s.id) + '">'
              : "▶ MOVIE") +
            "</div>",
        )
        .join("") +
      "</div>";
  } else if (mode === "play" || mode === "delete") {
    if (!s) {
      el.innerHTML = "<center>Gallery empty　·　C ↩</center>";
      return;
    }
    const photo = s.id.endsWith("jpg");
    el.innerHTML =
      (photo
        ? '<img style="transform:scale(' +
          mag +
          ')" src="' +
          media((!comparing && s.enhanced) || s.id) +
          '">'
        : '<video playsinline src="' + media(s.id) + '"></video>') +
      "<header>▶ " +
      (index + 1) +
      " / " +
      shots.length +
      "<span>" +
      (photo
        ? comparing
          ? "Original"
          : s.enhanced
            ? "Enhanced 2×"
            : s.state === "pending"
              ? "Developing…"
              : "Original"
        : "SET ▶") +
      "</span></header>";
    if (mode === "play") {
      const save = document.createElement("a");
      save.download = (comparing ? null : s.enhanced) || s.id;
      save.href = media(save.download);
      save.className = "download";
      save.textContent = s.temporary ? "↓ Download (temporary)" : photo ? "↓ Save / QR" : "↓ Save";
      if (photo)
        save.onclick = (e) => {
          e.preventDefault();
          openSave();
        };
      el.append(save);
    }
    if (mode === "delete")
      el.innerHTML +=
        "<center>Delete this capture? <br>SET · Delete　 F · Cancel</center>";
  } else if (mode === "live") {
    el.innerHTML =
      (disp < 2
        ? "<header>" +
          (movie
            ? "動画 MOVIE"
            : options[1]
              ? shotCount() + " SHOT"
              : "PHOTO") +
          " " +
          (!live && (movie || options[1]) ? "DEMO" : "") +
          "<span>" +
          String(shots.length).padStart(4, "0") +
          '　<span class="battery"></span></span></header>'
        : "") +
      (disp === 0
        ? "<footer>" +
          labels[fx] +
          '　<span id="zoom-readout">' +
          zoom.toFixed(1) +
          '×</span> <button class="strip-link" title="Choose a photo strip · S">' +
          (movie
            ? ""
            : options[1]
              ? printChoice
                ? layouts[printChoice.layout].label
                : paperNames[paper]
              : "↑ Strips") +
          "</button><span>" +
          (!movie && (options[0] || options[1]) ? "◷ 3s " : "") +
          (flash ? "ϟ" : "") +
          "</span></footer>"
        : "") +
      (focus || disp === 0
        ? '<i class="' + (focus ? "locked" : "") + '"></i>'
        : "") +
      (guides ? '<div class="guides"></div>' : "") +
      (isFaceLens(fx) ? '<div id="lens-status" role="status"></div>' : "");
    const link = el.querySelector<HTMLButtonElement>(".strip-link");
    if (link) {
      link.hidden = movie;
      link.onclick = () => action("strips", true);
    }
  }
}
function change(next: string) {
  cancelZoom();
  $("effect-name").textContent = "";
  if (next === "papers") message("");
  mode = next;
  mag = 1;
  comparing = false;
  focus = false;
  hud();
}
let recorder: MediaRecorder | undefined,
  started = 0;
let encodingVideo = false;
async function record() {
  if (recorder) {
    busy = true;
    syncFlip();
    recorder.stop();
    $("lamp").className = "";
    return;
  }
  busy = true;
  syncFlip();
  let feed: MediaStream | undefined;
  try {
    await setRecordingMode(true);
    paint(view(), fx, zoom, options[4], stamp());
    feed = view().captureStream(VIDEO_FPS);
    const stream = feed;
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audio = mic.getAudioTracks()[0];
      if (audio) stream.addTrack(audio);
    } catch {
      message("Mic unavailable · Recording silent video", 4000);
    }
    const formats = stream.getAudioTracks().length
      ? ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"]
      : ["video/mp4", "video/webm;codecs=vp8", "video/webm"];
    const mimeType = formats.find(m => MediaRecorder.isTypeSupported(m));
    const r = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 6_000_000,
      audioBitsPerSecond: 128_000,
    });
    const chunks: Blob[] = [];
    r.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    r.onstop = async () => {
      $("lamp").className = "";
      stream.getTracks().forEach(t => t.stop());
      recorder = undefined;
      encodingVideo = true;
      busy = true;
      syncFlip();
      let locked = false;
      try {
        if (!chunks.length) throw Error("Empty recording");
        const original = new Blob(chunks, { type: chunks[0].type || r.mimeType || mimeType || "video/webm" });
        let blob = original;
        $("rec").textContent = "60 FPS · SAVING";
        try {
          let shown = -1;
          blob = await lockVideo60(original, percent => {
            if (percent !== shown) { shown = percent; $("rec").textContent = "60 FPS · " + percent + "%"; }
          });
          locked = true;
        } catch (error) {
          console.warn("CFR unavailable; preserving original recording", error);
        }
        const data = new FormData();
        data.append("original", blob);
        shots.unshift(await saveCapture("/api/video", data, blob, blob.type.includes("mp4") ? "mp4" : "webm"));
        index = 0;
        change("play");
        message(locked ? "Saved · 60 FPS" : "Saved original · 60 FPS export unavailable on this browser", 6000);
      } catch (error) {
        console.error("Video save failed", error);
        message("Video save failed");
      } finally {
        await setRecordingMode(false);
        encodingVideo = false;
        $("rec").textContent = "";
        busy = false;
        syncFlip();
      }
    };
    r.onerror = event => {
      console.error("Recording error", event);
      message("Recording interrupted · Trying to save captured video", 8000);
    };
    r.start(1000);
    started = performance.now();
    recorder = r;
    syncFlip();
    $("lamp").className = "recording";
  } catch {
    feed?.getTracks().forEach(t => t.stop());
    await setRecordingMode(false);
    message("Recording unavailable");
  } finally {
    busy = false;
    syncFlip();
  }
}
let last = 0;
function loop(t: number) {
  requestAnimationFrame(loop);
  const zoomMoved = advanceZoom(t);
  if (switchingCamera || encodingVideo) return;
  if (recorder)
    $("rec").textContent =
      "● REC 60 " + new Date(Math.max(0, t - started)).toISOString().slice(14, 19);
  if (ready && mode === "effects" && t - last > 88) {
    last = t;
    $("hud")
      .querySelectorAll("canvas")
      .forEach((canvas, i) =>
        paint(canvas, effectBase() + i, zoom, options[4], "", false, true),
      );
  }
  const renderInterval = recorder ? 1000 / VIDEO_FPS - 1.5 : 31;
  if (!ready || (!zoomMoved && t - last < renderInterval) || !["live", "menu"].includes(mode)) return;
  last = t;
  paint(view(), fx, zoom, options[4], stamp());
}
async function dedication(line: string, opening = false) {
  const panel = $("gift");
  const title = document.createElement("h1"), body = document.createElement("p");
  title.textContent = "For " + gift.HER_NAME;
  panel.replaceChildren(title, body);
  panel.hidden = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    if (opening) {
      // Preserve the existing dedication exactly, beneath the pixel dissolve.
      body.textContent = line;
      await dissolveBoot();
    }
    await wait(reduced ? 80 : 280);
    // Browsers can block audio until a gesture; never block the welcome screen.
    try { tone(659, 0.42, 659); } catch {}
    if (!reduced) setTimeout(() => { try { tone(988, 0.48, 988); } catch {} }, 160);
    if (!opening && !reduced) {
      for (const letter of line) {
        body.textContent += letter;
        await wait(Math.min(47, 3200 / Math.max(1, line.length)));
      }
    } else body.textContent = line;
    await wait(reduced ? 500 : opening ? 1800 : 1400);
  } finally { panel.hidden = true; }
}
let showTutorial: () => void;
export async function boot(openTutorial: () => void, onFlipState?: (state: FlipState) => void, onDesktopState?: (state: DesktopState) => void) {
  showTutorial = openTutorial;
  if (onFlipState) updateFlip = onFlipState;
  if (onDesktopState) updateDesktop = onDesktopState;
  const intro = powerOn().catch(error => console.warn("Startup artwork unavailable", error));
  if (localHost) try {
    const values = await api("/api/config");
    for (const key of Object.keys(gift) as (keyof typeof gift)[]) {
      if (typeof values[key] === "string") gift[key] = values[key];
    }
    caption = gift.STRIP_MESSAGE;
  } catch {
    message("Check config.json · Using built-in messages", 6500);
  }
  await intro;
  await dedication(gift.MY_MESSAGE, true);
  try {
    await start();
    if (mobileCamera && cameraFacing === "environment") options[4] = false;
  } catch {
    message("Camera unavailable · Demo mode", 5000);
  }
  try {
    await refresh();
    if (serverAvailable === false)
      message("Browser saving on · Captures stay on this device", 5000);
  } catch {
    message("Gallery offline");
  }
  if (!document.createElement("canvas").getContext("webgl2"))
    message("WebGL2 unavailable · Limited effects", 5000);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    view().animate([{ opacity: 0 }, { opacity: 1 }], 450);
  ready = true;
  hud();
  try {
    if (!localStorage.getItem("moxie.tour.v1")) showTutorial();
  } catch {
    showTutorial();
  }
  requestAnimationFrame(loop);
  setInterval(() => {
    if (shots.some((s) => s.state === "pending")) refresh().catch(() => {});
  }, 2500);
}
// White viewport acts as a soft screen light. It is never drawn into the photo.
async function illuminateScreen() {
  const overlay = $("screen-flash");
  overlay.hidden = false;
  // Wait long enough for a display refresh and camera auto-exposure.
  await wait(260);
  if (live && typeof video.requestVideoFrameCallback === "function") {
    await new Promise<void>(resolve => {
      let id = 0;
      const timeout = window.setTimeout(() => { video.cancelVideoFrameCallback(id); resolve(); }, 100);
      id = video.requestVideoFrameCallback(() => { clearTimeout(timeout); resolve(); });
    });
  }
}
async function shoot() {
  busy = true;
  syncFlip();
  try {
    const strip = options[1],
      parts: Blob[] = [];
    const frameIds: string[] = [];
    stripActive = strip;
    cancelled = false;
    let surprise = false;
    const total = strip ? shotCount() : 1;
    for (let n = 0; n < total; n++) {
      if (options[0] || strip)
        for (let i = 3; i; i--) {
          if (cancelled) return;
          $("count").textContent =
            (strip ? n + 1 + "/" + total + " · " : "") + i;
          tone(980, 0.16, 980);
          $("lamp").className = "countdown";
          await wait(400);
          $("lamp").className = "";
          await wait(600);
        }
      $("count").textContent = "";
      if (cancelled) return;
      const still = document.createElement("canvas");
      const print = strip ? document.createElement("canvas") : undefined;
      const useScreenFlash = flash && !mobileCamera && !document.hidden;
      try {
        if (useScreenFlash) await illuminateScreen();
        if (cancelled) return;
        paint(still, fx, zoom, options[4], stamp(), true, false, print);
      } finally { $("screen-flash").hidden = true; }
      // Only encode extra enhancement inputs if the local backend can use them.
      const files = Promise.all([
        jpeg(still),
        serverAvailable === false ? Promise.resolve(null) : jpeg(frame),
        serverAvailable === false ? Promise.resolve(null) : jpeg(layer, "image/png"),
      ] as const);
      if (flash && mobileCamera)
        $("lcd").animate(
          [{ filter: "brightness(0) invert(1)" }, { filter: "none" }],
          { duration: 260 },
        );
      const [original, clean, overlay] = await files;
      if (print) parts.push(await jpeg(print));
      const form = new FormData();
      form.append("original", original);
      if (clean) form.append("clean", clean);
      if (overlay) form.append("layer", overlay);
      const saved = await saveCapture(
        "/enhance",
        form,
        original,
        "jpg",
        null,
        true,
      );
      frameIds.push(saved.id);
      shots.unshift(saved);
      if (saved.count === 10) surprise = true;
      if (saved.state === "failed")
        message("Enhancement unavailable · Original kept");
      hud();
    }
    if (strip) {
      const c = document.createElement("canvas");
      const images = await Promise.all(
        parts.map((blob) => createImageBitmap(blob)),
      );
      try {
        if (printChoice) drawPrint(c, images, printChoice, caption, stamp());
        else
          await renderStrip(
            c,
            images,
            paper,
            caption,
            stamp() || new Date().toLocaleDateString("sv-SE"),
          );
      } finally {
        images.forEach((image) => image.close());
      }
      const stripBlob = await jpeg(c);
      const form = new FormData();
      form.append("original", stripBlob);
      for (const name of frameIds) form.append("frames", name);
      shots.unshift(
        await saveCapture("/api/strip", form, stripBlob, "jpg", frameIds),
      );
    }
    index = 0;
    change("play");
    await wait(2000);
    if (saveKey) {
      pendingDedication = surprise;
      return;
    }
    await $("hud").animate(
      [{ transform: "none" }, { transform: "translate(50%,55%) scale(.01)" }],
      250,
    ).finished;
    if (saveKey) {
      pendingDedication = surprise;
      return;
    }
    if (surprise) await dedication(gift.TENTH_MESSAGE);
    change("live");
  } catch (error) {
    console.error("Capture failed", error);
    message("Capture failed · Storage unavailable");
  } finally {
    busy = false;
    syncFlip();
    stripActive = false;
    $("screen-flash").hidden = true;
    $("count").textContent = "";
    lockFocus(false);
  }
}
function lockFocus(enabled: boolean) {
  const track = (video.srcObject as MediaStream | null)?.getVideoTracks()[0];
  if (!track) return;
  const caps = track.getCapabilities?.() as { focusMode?: string[] };
  const focusMode = enabled ? "manual" : "continuous";
  if (
    caps?.focusMode?.includes("manual") &&
    caps.focusMode.includes("continuous")
  )
    void track
      .applyConstraints({
        advanced: [{ focusMode } as MediaTrackConstraintSet],
      })
      .catch(() => {});
}
export function action(k: string, down: boolean) {
  if (isZoomKey(k) && !down && zoomHold?.key === k) {
    advanceZoom(performance.now(), true);
    return;
  }
  if (saveKey) {
    if (down) saveKey(k);
    return;
  }
  if (stripActive && down && (k === "right" || k === "left")) {
    selectEffect(fx + (k === "right" ? 1 : -1));
    return;
  }
  if (stripActive && down && k === "menu") {
    cancelled = true;
    return;
  }
  if (!ready || busy) return;
  if (isZoomKey(k) && mode === "live") {
    if (down && canZoom() && zoomHold?.key !== k) {
      advanceZoom(performance.now());
      zoomHold = { key: k, start: performance.now(), initial: zoom };
    }
    return;
  }
  if (down) cancelZoom();
  if (mode === "play" && k === "save" && down) {
    openSave();
    return;
  }
  if (mode === "library") {
    if (down) libraryKey?.(k);
    return;
  }
  const input = $("hud").querySelector("input");
  if (input && down) {
    caption = input.value;
    hud();
    return;
  }
  const dir = k === "left" || k === "up" || k === "wide" ? -1 : 1;
  if (k === "shutter" && mode === "live") {
    if (!down && !focus) return;
    if (!movie && down) lockFocus(true);
    focus = down;
    hud();
    if (!down) void (movie ? record() : shoot());
    return;
  }
  if (k === "ok" && mode === "play" && shots[index]) {
    const clip = $("hud").querySelector("video");
    if (clip) {
      if (down) clip.paused ? void clip.play() : clip.pause();
    } else {
      comparing = down;
      hud();
    }
    return;
  }
  if (
    !down ||
    focus ||
    (recorder && !["left", "right", "wide", "tele", "disp"].includes(k))
  )
    return;
  if (mode === "delete") {
    if (k === "ok")
      (isBrowserShot(shots[index].id)
        ? deleteBrowserShot(shots[index].id)
        : api(media(shots[index].id), undefined, "DELETE")
      )
        .then(() => refresh())
        .then(() => change("play"))
        .catch(() => message("Delete failed"));
    else change("play");
    return;
  }
  if (k === "library" || (mode === "papers" && k === "bs")) {
    browseLibrary();
    return;
  }
  if (mode === "papers") {
    if (k === "ok") {
      paper = draft;
      printChoice = null;
      options[1] = true;
      movie = false;
      change("live");
      message(paperNames[paper] + " · 4 shots", 1400);
    } else if (["left", "right", "wide", "tele", "up", "down"].includes(k)) {
      draft = wrap(draft + dir, paperNames.length);
      positionPapers();
    } else if (["menu", "cancel", "camera", "strips"].includes(k))
      change("live");
    return;
  }
  if (k === "strips" || (mode === "live" && k === "up")) {
    draft = paper;
    change("papers");
    return;
  }
  if (mode === "live" && k === "down") {
    guides = !guides;
    hud();
    return;
  }
  if (k === "camera") {
    if (mode === "live") movie = !movie;
    change("live");
    return;
  }
  if (k === "play") {
    index = 0;
    change(mode === "play" ? "live" : "play");
    return;
  }
  if (k === "ar" && !recorder) {
    fx = AR_START;
    prepareFaces();
    change("effects");
    return;
  }
  if (k === "bs") {
    change(mode === "effects" ? "live" : "effects");
    return;
  }
  if (mode === "effects") {
    if (k === "ok") {
      if (isFaceLens(fx)) prepareFaces();
      change("live");
      announce();
      return;
    }
    const base = effectBase();
    if (k === "wide" || k === "tele") fx = wrap(fx + dir * 9, labels.length);
    if (k === "up" || k === "down") fx = base + wrap((fx % 9) + dir * 3, 9);
    if (k === "left" || k === "right") fx = wrap(fx + dir, labels.length);
    if (effectBase() !== base) {
      hud();
      return;
    }
    $("hud")
      .querySelectorAll(".grid button")
      .forEach((el, i) => el.classList.toggle("selected", fx % 9 === i));
    return;
  }
  if (k === "menu") {
    change(mode === "menu" ? "live" : "menu");
    return;
  }
  if (mode === "menu") {
    if (k === "up" || k === "down") row = wrap(row + dir, titles.length);
    if (["left", "right", "ok"].includes(k)) {
      if (row === 7) {
        row = 0;
        change("live");
        showTutorial();
        return;
      }
      if (row === 5) {
        draft = paper;
        change("papers");
        return;
      } else if (row === 6) {
        const input = document.createElement("input");
        input.value = caption;
        input.maxLength = 36;
        input.setAttribute("aria-label", "Strip caption");
        input.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === "Escape") {
            if (e.key === "Enter") caption = input.value;
            input.blur();
            hud();
          }
          e.stopPropagation();
        };
        $("hud").querySelector(".chosen")!.replaceChildren(input);
        input.focus();
        input.select();
        return;
      } else {
        options[row] = !options[row];
        setSound(options[3]);
      }
    }
  } else if (mode === "play" || mode === "grid") {
    if (!shots.length) return;
    if (k === "flash") {
      change("delete");
      return;
    }
    if (k === "wide" && mag === 1) {
      change("grid");
      return;
    }
    if (mode === "grid" && (k === "ok" || k === "tele")) {
      change("play");
      return;
    }
    if (k === "tele" || k === "wide") mag = Math.max(1, Math.min(4, mag + dir));
    else if (["left", "right", "up", "down"].includes(k)) {
      index = wrap(
        index + dir * (mode === "grid" && ["up", "down"].includes(k) ? 3 : 1),
        shots.length,
      );
      mag = 1;
    }
  } else {
    if (k === "flash" && !movie) flash = !flash;
    if (k === "disp") disp = (disp + 1) % 3;
    if (k === "left" || k === "right") {
      selectEffect(fx + dir);
      return;
    }
  }
  hud();
}
