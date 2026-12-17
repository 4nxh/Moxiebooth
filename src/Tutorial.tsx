import { useEffect, useState } from "react";

const steps = [
  {
    target: ".shutter",
    title: "Take a photo",
    text: "Hold the top shutter to focus. Release it to start the countdown, then smile! Space works too.",
  },
  {
    target: ".rocker, .flash, .disp",
    title: "Frame your shot",
    text: "Hold T to zoom smoothly in up to 5×, or hold W to zoom out. Release to stop. The lightning bolt toggles flash. On phones, tap FRONT / REAR above the screen to switch cameras. DISP changes the LCD.",
  },
  {
    target: ".bs, .dial",
    title: "Try a live effect",
    text: "Left and right cycle 63 effects. Press BS to preview nine at once, W or T to change pages, and SET to choose. Tap AR LENSES for face-tracked masks.",
  },
  {
    target: ".menu, .dial",
    title: "Make a photo strip",
    text: "Press ↑ to browse strip layouts. Choose with left or right, press SET, then take four poses. Turn off 4-shot strip in MENU.",
  },
  {
    target: ".camera, .shutter",
    title: "Record a movie",
    text: "Press the red camera key to switch modes. Press the shutter to start and again to stop. Allow microphone access for sound.",
  },
  {
    target: ".play, .dial, .camera",
    title: "See your shots",
    text: "Press ▶ and browse with left or right. Choose Save / QR to download or open on your phone. Hold SET to compare photos or tap to play a movie.",
  },
  {
    target: ".flash, .dial",
    title: "Keep your favourites",
    text: "Shots save automatically on this computer. In playback, press the trash key, then SET to delete or trash again to cancel. Replay this guide in MENU.",
  },
];

export function Tutorial({ close }: { close: () => void }) {
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const last = index === steps.length - 1;
  function finish() {
    try {
      localStorage.setItem("moxie.tour.v1", "done");
    } catch {
      // The guide can still be dismissed when browser storage is disabled.
    }
    close();
  }
  function next() {
    if (last) finish();
    else setIndex(index + 1);
  }
  function back() {
    setIndex(Math.max(0, index - 1));
  }
  useEffect(() => {
    const controls = document.querySelectorAll(step.target);
    controls.forEach((el) => el.classList.add("guided"));
    return () => controls.forEach((el) => el.classList.remove("guided"));
  }, [step]);
  return (
    <div
      className="tutorial"
      role="dialog"
      aria-label="Camera tutorial"
      onKeyDown={(e) => {
        if (e.repeat) return;
        if (e.key === "Escape") finish();
        if (e.key === "ArrowLeft") back();
        if (e.key === "ArrowRight") next();
      }}
    >
      <div className="tour-top">
        <span>
          使い方　{index + 1} / {steps.length}
        </span>
        <button onClick={finish}>Skip</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h2>{step.title}</h2>
        <p>{step.text}</p>
      </div>
      <div className="tour-bottom">
        <button aria-disabled={!index} onClick={back}>
          Back
        </button>
        <button autoFocus onClick={next}>
          {last ? "Finish" : "Next"}
        </button>
      </div>
    </div>
  );
}
