import { useEffect, useState } from "react";
import { adjustCamera, toggleScreenFlash, type DesktopState } from "./control";

type ColorControl = "tint" | "warmth";
const signed = (value: number) => value > 0 ? "+" + value : String(value);
function Glyph({ name }: { name: "flash" | "up" | "down" | ColorControl }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === "flash" ? <path d="M13 2 4 14h7l-1 8 10-13h-7z" fill="currentColor" strokeWidth="1"/> :
      name === "tint" ? <><path d="M12 3C8 9 5 12 5 16a7 7 0 0 0 14 0c0-4-3-7-7-13z"/><path d="M12 10v12"/><path d="M8 15h1m6 0h1"/></> :
      name === "warmth" ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></> :
      <><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>{name === "up" && <path d="M12 8v8"/>}</>}
  </svg>;
}
export function DesktopControls({ state, blocked }: { state: DesktopState; blocked: boolean }) {
  const [open, setOpen] = useState<ColorControl | null>(null);
  const disabled = blocked || !state.enabled;
  useEffect(() => { if (disabled) setOpen(null); }, [disabled]);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest(".desktop-adjustments"))
        setOpen(null);
    };
    const escape = (event: KeyboardEvent) => { if(event.key === "Escape") setOpen(null); };
    document.addEventListener("pointerdown",close);
    document.addEventListener("keydown",escape);
    return () => { document.removeEventListener("pointerdown",close); document.removeEventListener("keydown",escape); };
  }, [open]);
  const ev = signed(Number((state.exposure / 3).toFixed(1)));
  return <div className="desktop-adjustments" aria-label="Desktop camera adjustments">
    <div className="adjust-heading">ADJUST</div>
    <button type="button" className="adjust-round flash-toggle" disabled={disabled || !state.flashEnabled}
      aria-label="Screen flash" aria-pressed={state.flash} title="Full-screen flash (on/off)"
      onClick={() => toggleScreenFlash()}>
      <Glyph name="flash"/><span>FLASH</span>
    </button>
    <div className="adjust-readout">{state.flash ? "ON" : "OFF"}</div>
    <div className="adjust-divider"/>
    <button type="button" className="adjust-round" disabled={disabled || state.exposure >= 6}
      aria-label="Exposure up" title="Increase exposure by 1/3 EV" onClick={() => adjustCamera("exposure",state.exposure+1)}>
      <Glyph name="up"/><span>EV +</span>
    </button>
    <output className="adjust-readout ev-value" aria-label="Exposure">{ev} EV</output>
    <button type="button" className="adjust-round" disabled={disabled || state.exposure <= -6}
      aria-label="Exposure down" title="Decrease exposure by 1/3 EV" onClick={() => adjustCamera("exposure",state.exposure-1)}>
      <Glyph name="down"/><span>EV −</span>
    </button>
    <div className="adjust-divider"/>
    {(["tint","warmth"] as const).map(name =>
      <div className="adjust-color" key={name}>
        <button type="button" className={"adjust-round "+(state[name] ? "adjusted" : "")}
          aria-label={name === "tint" ? "Tint" : "Warmth"} aria-expanded={open === name}
          aria-controls={open === name ? "adjust-color-popover" : undefined}
          disabled={disabled} onClick={() => setOpen(open === name ? null : name)}>
          <Glyph name={name}/><span>{name.toUpperCase()}</span>
        </button>
        <output className="adjust-readout">{signed(state[name])}</output>
        {open === name && <div className="adjust-popover" id="adjust-color-popover">
          <div className="adjust-popover-title">
            <strong>{name === "tint" ? "TINT" : "WARMTH"}</strong><output>{signed(state[name])}</output>
          </div>
          <input type="range" min="-100" max="100" step="5" value={state[name]}
            className={name === "tint" ? "tint-slider" : "warmth-slider"}
            aria-label={name === "tint" ? "Tint amount" : "Warmth amount"}
            onChange={event => adjustCamera(name, Number(event.currentTarget.value))}/>
          <div className="adjust-endpoints"><span>{name === "tint" ? "GREEN" : "COOL"}</span><span>{name === "tint" ? "MAGENTA" : "WARM"}</span></div>
          <button type="button" className="adjust-reset" onClick={() => adjustCamera(name,0)}>RESET</button>
        </div>}
      </div>)}
  </div>;
}
