import data from "./printData.json";
import { cover } from "./strips";
export const layouts = data.layouts;
const finishes = [
  "Classic",
  "Foil",
  "Checker",
  "Cinema",
  "Stitched",
  "Tidal",
  "Petal",
  "Confetti",
  "Gallery",
];
const archive = [
  "Silent Cinema",
  "Sunday Comic",
  "Art Deco",
  "Matinee Ticket",
  "Archival Postcard",
  "Paper Theatre",
];
type Design = {
  name: string;
  group: string;
  finish: string;
  paper: string;
  ink: string;
  accent: string;
  motif: string;
  trim: number;
};
export const designs: Design[] = [];
function blend(a: string, b: string, t: number) {
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - t) +
            parseInt(b.slice(i, i + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function textInk(paper: string) {
  const light = [1, 3, 5].reduce(
    (sum, k, i) =>
      sum + parseInt(paper.slice(k, k + 2), 16) * [0.21, 0.72, 0.07][i],
    0,
  );
  return light > 145 ? "#261d23" : "#fff7e8";
}
for (const [
  collection,
  title,
  background,
  ink,
  accent,
  motif,
  trim,
] of data.frames) {
  const group = String(collection),
    theme = data.themes[group as keyof typeof data.themes];
  finishes.forEach((finish, i) => {
    const paper = i
      ? blend(
          String(background),
          [
            theme.ground,
            theme.shadow,
            theme.paper,
            theme.shadow,
            theme.paper,
            theme.signal,
            theme.paper,
            theme.ground,
            theme.paper,
          ][i],
          0.58,
        )
      : String(background);
    designs.push({
      name: String(title) + (i ? " · " + theme.editions[i - 1] : ""),
      group,
      finish,
      paper,
      ink: i ? textInk(paper) : String(ink),
      accent: i ? blend(String(accent), theme.signal, 0.5) : String(accent),
      motif: String(motif),
      trim: (Number(trim) + i) % 4,
    });
  });
}
data.stars.forEach(([name, paper, ink, accent], i) => {
  archive.forEach((finish, j) =>
    designs.push({
      name,
      group: "Vintage Cartoons",
      finish,
      paper,
      ink,
      accent,
      trim: j % 4,
      motif: [
        "film",
        "ribbon",
        "heart",
        "flower",
        "star",
        "bubble",
        "spark",
        "wave",
        "leaf",
        "heart",
        "cat",
        "bunny",
        "planet",
        "moon",
        "diamond",
        "cloud",
      ][i],
    }),
  );
});
export type PrintChoice = { design: Design; layout: number; paper?: string };
const icons: Record<string, string> = {
  heart: "M0 9C-22 -5 -6 -16 0 -6C6 -16 22 -5 0 9",
  star: "M0 -10L3 -4 10 -3 5 2 6 9 0 6 -6 9 -5 2 -10 -3 -3 -4Z",
  diamond: "M0 -10L8 0 0 10 -8 0Z",
  spark: "M0 -11Q1 -1 10 0Q1 1 0 11Q-1 1 -10 0Q-1 -1 0 -11",
  moon: "M5 -9A10 10 0 1 0 9 5Q-5 5 5 -9",
  cat: "M-8 -2L-9 -10 -3 -6Q0 -7 3 -6L9 -10 8 -2Q11 9 0 9Q-11 9 -8 -2",
  bunny: "M-6 -2Q-12 -18 -4 -12L0 -4Q3 -19 8 -11L6 -2Q13 9 0 9Q-13 9 -6 -2",
  fox: "M0 10L-9 0 -10 -10 -3 -5 3 -5 10 -10 9 0Z",
  bear: "M-8 -3A4 4 0 1 1 -4 -7L4 -7A4 4 0 1 1 8 -3A9 9 0 1 1 -8 -3",
  film: "M-10 -8H10V8H-10Z M-7 -4H7V4H-7Z",
  pine: "M0 -11L7 -2H4L10 6H2V10H-2V6H-10L-4 -2H-7Z",
  lantern: "M-4 -10H4V-7Q14 0 4 7H1V11H-1V7H-4Q-14 0 -4 -7Z",
  gift: "M-9 -5H-1V9H-9Z M1 -5H9V9H1Z M0 -6Q-11 -13 -6 -6Z M0 -6Q11 -13 6 -6Z",
  cake: "M-9 1H9V9H-9Z M-1 -6H1V0H-1Z M0 -7Q-4 -9 0 -12Q4 -9 0 -7",
  cloud: "M-7 6A5 5 0 0 1 -7 -4A7 7 0 0 1 6 -4A5 5 0 0 1 7 6Z",
  ribbon: "M0 0Q-14 -14 -9 4L-2 1 -6 10 -2 8 0 1 2 8 6 10 2 1 9 4Q14 -14 0 0",
  butterfly:
    "M0 0Q-12 -17 -10 -2L-5 1Q-12 11 -3 8L0 2 3 8Q12 11 5 1L10 -2Q12 -17 0 0",
  leaf: "M-8 9Q-12 -9 9 -10Q10 10 -8 9",
  wave: "M-10 0Q-4 -8 0 0T10 0V5Q4 12 0 5T-10 5Z",
  ghost: "M-9 9V0A9 9 0 1 1 9 0V9L4 6 0 10 -4 6Z",
  balloon: "M-2 7A8 9 0 1 1 2 7L4 10H-4Z",
  planet: "M-10 6L-6 1A7 7 0 0 1 6 -4L11 -6 7 -1A7 7 0 0 1 -6 4Z",
  candy: "M-10 -6L-5 -3A6 6 0 0 1 5 -3L10 -6V6L5 3A6 6 0 0 1 -5 3L-10 6Z",
  mittens: "M-6 9V-5Q-2 -15 4 -6V0Q10 -6 8 1L4 9Z",
  fan: "M0 9L-10 -4Q0 -14 10 -4Z",
  ornament: "M-2 -8V-11H2V-8A8 8 0 1 1 -2 -8",
  coin: "M0 -10A10 10 0 1 0 .1 -10 M-3 -3H3V3H-3Z",
  bubble: "M0 -10A10 10 0 1 0 .1 -10 M0 -8A8 8 0 1 0 .1 -8",
  pumpkin: "M0 -6Q-12 -10 -10 2Q-8 12 0 8Q12 11 10 -1Q9 -9 1 -6L3 -10H0Z",
  knot: "M0 -9L9 0 0 9 -9 0Z M0 -5L5 0 0 5 -5 0Z",
};
const symbols = Object.fromEntries(
  Object.entries(icons).map(([name, path]) => [name, new Path2D(path)]),
);
function mark(
  c: CanvasRenderingContext2D,
  key: string,
  x: number,
  y: number,
  r: number,
  fill: string,
  ink: string,
) {
  c.save();
  c.translate(x, y);
  c.scale(r / 10, r / 10);
  c.fillStyle = fill;
  const dot = (x: number, y: number, r: number) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  if (symbols[key]) c.fill(symbols[key], "evenodd");
  else if (key === "snow") {
    c.strokeStyle = fill;
    c.lineWidth = 1.7;
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -10);
      c.moveTo(-3, -7);
      c.lineTo(0, -5);
      c.lineTo(3, -7);
      c.stroke();
    }
  } else if (key === "berry") {
    dot(-4, -2, 5);
    dot(4, -2, 5);
    dot(0, 5, 5);
  } else if (key === "dot") dot(0, 0, 7);
  else {
    const petals = key === "blossom" ? 5 : 7;
    for (let i = 0; i < petals; i++) {
      c.rotate((2 * Math.PI) / petals);
      dot(0, -6, 4);
    }
    c.fillStyle = ink;
    dot(0, 0, 2);
  }
  if (["bunny", "cat", "bear", "fox", "ghost"].includes(key)) {
    c.fillStyle = ink;
    dot(-3, 0, 1);
    dot(3, 0, 1);
    dot(0, 3, 0.7);
  }
  c.restore();
}
export function drawPrint(
  canvas: HTMLCanvasElement,
  frames: (ImageBitmap | HTMLCanvasElement)[],
  choice: PrintChoice,
  caption: string,
  date: string,
  preview = false,
) {
  const { design: d, layout } = choice;
  const {
    width: w,
    height: h,
    padding: p,
    gap,
    columns,
    rows,
    cellWidth: cw,
    cellHeight: ch,
    radius,
    slotCount,
  } = layouts[layout];
  const scale = preview ? 560 / Math.max(w, h) : 1;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  const bg = choice.paper || d.paper,
    ink = choice.paper ? textInk(bg) : d.ink,
    a = d.accent;
  const x0 = (w - columns * cw - (columns - 1) * gap) / 2,
    bottom = p + rows * ch + (rows - 1) * gap;
  const border = Math.min(x0, p),
    u = border * 0.34;
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  c.fillStyle = a;
  c.strokeStyle = a;
  c.lineWidth = border * 0.065;
  const finish = d.finish;
  if (
    finish === "Checker" ||
    finish === "Sunday Comic" ||
    finish === "Confetti"
  ) {
    const step = finish === "Checker" ? border * 0.56 : border * 0.39;
    c.globalAlpha = finish === "Confetti" ? 0.72 : 0.32;
    for (let i = 0; i < w / step; i++)
      for (let j = 0; j < h / step; j++) {
        if (finish === "Checker") {
          if ((i + j) % 2) c.fillRect(i * step, j * step, step, step);
        } else if (finish === "Sunday Comic") {
          c.beginPath();
          c.arc((i + 0.5) * step, (j + 0.5) * step, step * 0.19, 0, 7);
          c.fill();
        } else if ((i * 5 + j * 7) % 13 === 0)
          mark(
            c,
            "spark",
            i * step,
            j * step,
            step * 0.55,
            (i + j) % 2 ? a : ink,
            ink,
          );
      }
    c.globalAlpha = 1;
  }
  if (["Cinema", "Silent Cinema", "Matinee Ticket"].includes(finish)) {
    for (const side of [0, w - x0 * 0.84]) {
      c.fillStyle = ink;
      c.fillRect(side, 0, x0 * 0.84, h);
      c.fillStyle = bg;
      for (let j = 0; j < h; j += border * 0.97) {
        c.beginPath();
        c.roundRect(
          side + x0 * 0.19,
          j + border * 0.17,
          x0 * 0.46,
          border * 0.52,
          5,
        );
        c.fill();
      }
    }
  } else if (finish === "Tidal" || finish === "Paper Theatre") {
    for (const side of [0, w]) {
      c.fillStyle = a;
      for (let y = 0; y < h; y += border * 1.3) {
        c.beginPath();
        c.arc(side, y, border * 0.83, 0, 7);
        c.fill();
      }
    }
  } else {
    if (finish === "Foil") {
      const shine = c.createLinearGradient(0, 0, w, h);
      [a, "#fff7cb", "#c49a46", "#fffedf", a].forEach((color, i) =>
        shine.addColorStop(i / 4, color),
      );
      c.strokeStyle = shine;
      c.lineWidth = border * 0.23;
    }
    if (["Stitched", "Archival Postcard"].includes(finish))
      c.setLineDash([16, 10]);
    c.strokeRect(u * 0.65, u * 0.65, w - 1.3 * u, h - 1.3 * u);
    c.setLineDash([]);
    if (d.trim === 3 || ["Gallery", "Art Deco"].includes(finish))
      c.strokeRect(1.1 * u, 1.1 * u, w - 2.2 * u, h - 2.2 * u);
  }
  for (let i = 0; i < slotCount; i++) {
    const x = x0 + (i % columns) * (cw + gap),
      y = p + Math.floor(i / columns) * (ch + gap);
    c.fillStyle = finish === "Gallery" ? "#fffdf4" : ink;
    c.beginPath();
    c.roundRect(x - 4, y - 4, cw + 8, ch + 8, radius + 4);
    c.fill();
    cover(c, frames[i % frames.length], [x, y, cw, ch, radius]);
    if (d.trim === 0 || finish === "Petal") {
      mark(c, finish === "Petal" ? "blossom" : d.motif, x, y, 1.22 * u, a, ink);
      mark(c, d.motif, x + cw, y + ch, u, a, ink);
    }
    if (finish === "Art Deco")
      for (const dx of [0, cw])
        mark(c, "diamond", x + dx, y + ch / 2, u * 1.3, a, ink);
  }
  if (d.trim === 1 || finish === "Petal")
    for (let j = p; j < bottom; j += p * 1.65)
      for (const x of [x0 * 0.5, w - x0 * 0.5])
        mark(c, d.motif, x, j, u, a, ink);
  if (d.trim === 2) {
    c.fillStyle = a;
    c.fillRect(
      w * 0.18,
      bottom + (h - bottom) * 0.18,
      w * 0.64,
      Math.max(4, border * 0.09),
    );
  }
  for (const x of [0.28, 0.39, 0.5, 0.61, 0.72])
    mark(
      c,
      d.motif,
      x * w,
      p * 0.5,
      u * (x === 0.5 ? 1.15 : 0.7),
      x === 0.5 ? ink : a,
      ink,
    );
  const tail = h - bottom;
  c.textAlign = "center";
  c.fillStyle = ink;
  const size = Math.min(w * 0.061, tail * 0.29);
  c.font = "italic bold " + size + "px Georgia, serif";
  c.fillText(caption || d.name, w / 2, bottom + 0.51 * tail, w * 0.68);
  c.font = size * 0.48 + "px DotGothic16";
  c.fillText(date, w / 2, bottom + 0.76 * tail, w * 0.66);
  for (const x of [0.12, 0.88])
    mark(
      c,
      d.motif,
      x * w,
      bottom + tail * 0.5,
      Math.min(u * 1.7, tail * 0.18),
      a,
      ink,
    );
}
