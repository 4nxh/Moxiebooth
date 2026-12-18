import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/zen-kaku-gothic-new/700.css";
import "@fontsource/dotgothic16/400.css";
import "./camera.css";
import "./viewfinder.css";
import { Tutorial } from "./Tutorial";
import { DesktopControls } from "./DesktopControls";
import { mobileCamera } from "./render";

let audio: AudioContext;
export let sound = true;
export function tone(freq = 700, time = 0.045, end = 110) {
  if (!sound) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, t + time);
  g.gain.value = 0.105;
  g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + time);
}
const keys: Record<string, string> = {
  " ": "shutter",
  "-": "wide",
  "+": "tele",
  "=": "tele",
  c: "camera",
  p: "play",
  m: "menu",
  d: "disp",
  arrowleft: "left",
  arrowright: "right",
  arrowup: "up",
  arrowdown: "down",
  enter: "ok",
  b: "bs",
  a: "ar",
  s: "strips",
  l: "library",
  q: "save",
  escape: "cancel",
  delete: "flash",
  f: "flash",
};
function Camera() {
  const [held, hold] = useState("");
  const [tour, setTour] = useState(false);
  const [desktop, setDesktop] = useState<DesktopState>({ enabled: false, flash: false, flashEnabled: true, exposure: 0, tint: 0, warmth: 0 });
  const [flip, setFlip] = useState<FlipState>({ enabled: false, facing: "user", switching: false });
  function key(name: string, down: boolean) {
    hold(down ? name : "");
    if (down) tone(name === "shutter" ? 1250 : 680);
    else if (name === "shutter") tone(370, 0.105, 60);
    action(name, down);
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      const zoomKey = keys[e.key.toLowerCase()];
      // Always stop a held zoom on keyup, even if focus/modifiers changed.
      if (e.type === "keyup" && (zoomKey === "wide" || zoomKey === "tele")) {
        key(zoomKey, false);
        return;
      }
      if (document.querySelector(".tutorial")) return;
      if (
        (e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement) &&
        e.key !== "Escape"
      )
        return;
      if (
        (e.target instanceof HTMLButtonElement ||
          e.target instanceof HTMLAnchorElement) &&
        e.target.closest("#hud, .flip-camera, .desktop-adjustments") &&
        ["Enter", " "].includes(e.key)
      )
        return;
      const id = keys[e.key.toLowerCase()];
      if (!id || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) key(id, e.type === "keydown");
    };
    window.onkeydown = window.onkeyup = handle;
    const releaseControls = () => { cancelZoom(); hold(""); };
    const visibility = () => { if (document.hidden) releaseControls(); };
    window.addEventListener("blur", releaseControls);
    window.addEventListener("pagehide", releaseControls);
    document.addEventListener("visibilitychange", visibility);
    boot(() => {
      cancelZoom();
      hold("");
      setTour(true);
    }, setFlip, setDesktop);
    return () => {
      window.removeEventListener("blur", releaseControls);
      window.removeEventListener("pagehide", releaseControls);
      document.removeEventListener("visibilitychange", visibility);
      if (window.onkeydown === handle) window.onkeydown = null;
      if (window.onkeyup === handle) window.onkeyup = null;
      cancelZoom();
    };
  }, []);
  function btn(id: string, title: string, content: ReactNode) {
    return (
      <button
        disabled={tour}
        title={title}
        aria-label={title}
        className={id + (held === id ? " held" : "")}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          key(id, true);
        }}
        onPointerUp={() => key(id, false)}
        onPointerCancel={() => { cancelZoom(id); hold(""); }}
        onLostPointerCapture={() => cancelZoom(id)}
        onClick={(e) => {
          if (e.detail === 0) {
            key(id, true);
            key(id, false);
          }
        }}
      >
        {content}
      </button>
    );
  }
  return (
    <>
    <main>
      <div className="camera-case">
        <div className="body">
          {!mobileCamera && <DesktopControls state={desktop} blocked={tour} />}
          {btn("shutter", "Shutter · Space", "")}
          <svg
            className="brand"
            viewBox="100 360 1035 522"
            role="img"
            aria-label="Moxie Booth"
          >
            <defs>
              <filter id="chrome" colorInterpolationFilters="sRGB">
                {/* Key out the warm paper using the emblem's red channel contrast. */}
                <feColorMatrix
                  values="1 0 0 0 0
                                     0 1 0 0 0
                                     0 0 1 0 0
                                     4 -4 0 0 -.16"
                />
              </filter>
            </defs>
            <image
              href="/moxie-emblem.png"
              width="1254"
              height="1254"
              filter="url(#chrome)"
            />
          </svg>
          {mobileCamera && (
            <button
              type="button"
              className="flip-camera"
              disabled={tour || !flip.enabled}
              aria-label={flip.facing === "user" ? "Switch to rear camera" : "Switch to front camera"}
              aria-pressed={flip.facing === "environment"}
              aria-busy={flip.switching}
              title={flip.facing === "user" ? "Switch to rear camera" : "Switch to front camera"}
              onClick={() => void flipCamera()}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4" />
                <rect x="8" y="9" width="8" height="6" rx="1.4" />
                <circle cx="12" cy="12" r="1.4" />
              </svg>
              <span>{flip.switching ? "…" : flip.facing === "user" ? "FRONT" : "REAR"}</span>
            </button>
          )}
          <div className="lcd" id="lcd">
            <canvas id="view" />
            <div id="hud" />
            <div id="count" />
            <div id="notice" />
            <div id="rec" />
            <div id="effect-name" aria-live="polite" />
            <div id="gift" hidden />
            <canvas id="boot-screen" aria-hidden="true" data-phase="power" />
            {tour && <Tutorial close={() => setTour(false)} />}
          </div>
          <div className="engraved">MOXIE BOOTH · MB-01</div>
          <i id="lamp" />
          <div className="rocker">
            {btn("wide", "Zoom out · −", "W")}
            {btn("tele", "Zoom in · +", "T")}
          </div>
          <div className="grip" />
          {btn(
            "play",
            "Playback · P",
            <svg viewBox="0 0 24 18">
              <rect
                x="1"
                y="1"
                width="22"
                height="16"
                rx="3"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path d="M9 4L17 9 9 14Z" />
            </svg>,
          )}
          {btn(
            "camera",
            "Photo / Movie · C",
            <svg viewBox="0 0 24 18">
              <path d="M1 4H6L8 1H16L18 4H23V17H1Z" />
              <circle cx="12" cy="10" r="4" fill="#ddd" />
            </svg>,
          )}
          {btn("menu", "Menu · M", "MENU")}
          {btn("disp", "Display · D", "DISP")}
          <div
            className="dial"
            onWheel={(e) => {
              if (tour || e.ctrlKey || Math.abs(e.deltaY) < 1) return;
              const dial = e.currentTarget;
              if (performance.now() - Number(dial.dataset.tick || 0) < 140)
                return;
              dial.dataset.tick = String(performance.now());
              const id = e.deltaY > 0 ? "right" : "left";
              key(id, true);
              key(id, false);
            }}
          >
            {(["up", "left", "right", "down"] as const).map((id, i) => (
              <span key={id}>{btn(id, id, ["▲", "◀", "▶", "▼"][i])}</span>
            ))}
            {btn("ok", "Set / Hold to compare · Enter", "SET")}
          </div>
          {btn("bs", "Best Shot effects · B", "BS")}
          {btn(
            "flash",
            "Delete / Flash · F",
            <svg viewBox="0 0 32 20">
              <path d="M2 6h12l-1 13H3zM1 3h14v2H1zM6 1h4v3H6zM25 1h5l-5 7h6l-10 12 3-9h-5z" />
            </svg>,
          )}
        </div>
      </div>
    </main>
    <div id="screen-flash" hidden aria-hidden="true" />
    </>
  );
}
import { boot, action, flipCamera, cancelZoom, type FlipState, type DesktopState } from "./control";
export function setSound(value: boolean) {
  sound = value;
}
createRoot(document.getElementById("root")!).render(<Camera />);
