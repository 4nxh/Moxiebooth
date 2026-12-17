type Rect = [number, number, number, number, number];
type Template = {
  name: string;
  crop: Rect;
  windows: Rect[];
  cutouts?: string[];
};
// Source coordinates keep the paper edges, bows and flowers aligned at any print size.
const templates: Template[] = [
  {
    name: "Cherry Chrome",
    crop: [0, 0, 724, 2172, 0],
    windows: [315, 766, 1200, 1610].map((y, i) => [
      62,
      y,
      597,
      [404, 387, 363, 374][i],
      55,
    ]),
  },
  {
    name: "Fuji Letter",
    crop: [13, 60, 258, 910, 19],
    windows: [
      [47, 130, 189, 150, 0],
      [46, 331, 196, 161, 0],
      [49, 535, 196, 147, 0],
      [46, 720, 191, 142, 0],
    ],
    cutouts: [
      "",
      "M44 435 L60 446 73 431 87 443 114 442 106 456 122 475 100 490 91 510 44 508Z",
      "M44 530H68L44 561Z",
    ],
  },
  {
    name: "Film 400",
    crop: [287, 77, 238, 885, 22],
    windows: [133, 321, 512, 702].map((y) => [322, y, 167, 170, 11]),
  },
  {
    name: "Silver Heart",
    crop: [539, 60, 229, 905, 22],
    windows: [
      [557, 133, 190, 174, 20],
      [557, 323, 190, 177, 20],
      [558, 516, 189, 172, 18],
      [558, 703, 187, 175, 18],
    ],
    cutouts: [
      "M685 126L708 149L741 126Z M554 129H576L572 155Z",
      "M677 504Q718 470 751 469V506Z",
      "M656 511L670 532Q702 526 729 511Z",
    ],
  },
  {
    name: "Sakura Moon",
    crop: [784, 71, 233, 892, 23],
    windows: [
      [805, 155, 192, 156, 14],
      [805, 331, 192, 157, 14],
      [805, 507, 192, 161, 14],
      [805, 687, 191, 155, 14],
    ],
    cutouts: [
      "M862 150L896 158 906 171 914 165 942 188 947 177 926 150Z M802 293L817 315H801Z",
      "M985 451L1000 430V450Z M802 496L820 481V492Z",
      "",
      "M905 847Q970 825 1000 804V849Z M800 846L823 830 857 846Z",
    ],
  },
  {
    name: "Camcorder",
    crop: [1034, 74, 232, 886, 24],
    windows: [
      [1049, 133, 205, 160, 18],
      [1049, 326, 205, 163, 18],
      [1049, 517, 205, 162, 18],
      [1049, 706, 205, 166, 18],
    ],
  },
  {
    name: "Bunny Club",
    crop: [1279, 50, 239, 914, 22],
    windows: [
      [1304, 125, 189, 151, 11],
      [1304, 325, 189, 160, 11],
      [1304, 530, 189, 147, 10],
      [1304, 715, 189, 155, 10],
    ],
    cutouts: [
      "M1300 122H1340L1300 150Z M1457 122L1498 140V120Z",
      "M1455 320L1473 345 1500 331V313Z",
      "M1300 526L1300 573 1320 574 1336 527 1363 574 1384 559 1363 522Z M1464 683L1489 633 1499 648V683Z",
      "M1399 879L1416 854 1439 869 1498 853V878Z",
    ],
  },
];
export const paperNames = [
  "Cream",
  "Blush",
  "Charcoal",
  ...templates.map((t) => t.name),
];
const art = ["/cherry.png", "/film.png"].map((src) => {
  const img = new Image();
  img.src = src;
  return img;
});
type Frame = ImageBitmap | HTMLCanvasElement;
export function cover(
  g: CanvasRenderingContext2D,
  source: Frame,
  [x, y, w, h, r]: Rect,
  cutout = "",
) {
  const s = Math.max(w / source.width, h / source.height);
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.clip();
  if (cutout) {
    const mask = new Path2D(cutout);
    mask.rect(x - 1, y - 1, w + 2, h + 2);
    g.clip(mask, "evenodd");
  }
  g.drawImage(
    source,
    x + (w - source.width * s) / 2,
    y + (h - source.height * s) / 2,
    source.width * s,
    source.height * s,
  );
  g.restore();
}
export async function renderStrip(
  canvas: HTMLCanvasElement,
  frames: Frame[],
  id: number,
  caption: string,
  date: string,
  preview = false,
) {
  const template = templates[id - 3];
  const image = art[id === 3 ? 0 : 1];
  if (template) await image.decode();
  const [left, top, w, h, r] = template?.crop ?? [0, 0, 1600, 4000, 0];
  canvas.height = preview ? 620 : 4000;
  canvas.width = Math.round((w * canvas.height) / h);
  const g = canvas.getContext("2d")!;
  g.scale(canvas.width / w, canvas.height / h);
  g.translate(-left, -top);
  g.fillStyle = ["#fffaeb", "#ffdedf", "#242320"][id] || "#fffaf0";
  if (!preview || !template) g.fillRect(left, top, w, h);
  if (!template) {
    frames.forEach((f, i) => cover(g, f, [80, 80 + i * 870, 1440, 810, 0]));
    g.textAlign = "center";
    g.fillStyle = id === 2 ? "#fffdf5" : "#252522";
    g.font = "115px DotGothic16";
    g.fillText(caption, 800, 3750, 1440);
    g.font = "66px DotGothic16";
    g.fillText(date, 800, 3900);
    return;
  }
  g.beginPath();
  g.roundRect(left, top, w, h, r);
  g.clip();
  const artwork = () => g.drawImage(image, left, top, w, h, left, top, w, h);
  if (id !== 3) artwork();
  frames.forEach((f, i) => {
    const rect = template.windows[i];
    cover(g, f, rect, template.cutouts?.[i]);
    if (id === 8) {
      const [x, y, a, b] = rect;
      g.strokeStyle = "#fff";
      g.lineWidth = 1.4;
      for (const dx of [1, -1])
        for (const dy of [1, -1]) {
          const u = dx === 1 ? x + 12 : x + a - 12,
            v = dy === 1 ? y + 12 : y + b - 12;
          g.beginPath();
          g.moveTo(u + 11 * dx, v);
          g.lineTo(u, v);
          g.lineTo(u, v + 11 * dy);
          g.stroke();
        }
    }
  });
  if (id === 3) artwork();
  if (id === 8) {
    g.fillStyle = "#191418";
    g.fillRect(1050, 300, 201, 18);
    g.fillStyle = "white";
    g.font = "12px DotGothic16";
    g.fillText(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      1056,
      313,
    );
    g.textAlign = "right";
    g.fillText(date, 1248, 313, 106);
  }
  // A narrow inscription fits inside the existing border or film leader.
  const [x, y, color, bg] = [
    [362, 2102, "#fff8e9", ""],
    [143, 105, "#352d25", ""],
    [406, 923, "#ffe4a4", "#17120edb"],
    [677, 930, "#fff", "#3e3149d9"],
    [892, 924, "#fff", "#151934de"],
    [1150, 919, "#fff", "#100f15e8"],
    [1397, 102, "#3a283a", "#fff6eee8"],
  ][id - 3] as [number, number, string, string];
  const size = id === 3 ? 29 : 10;
  g.textAlign = "center";
  g.font = "bold " + size + "px DotGothic16";
  const text = [caption, id === 8 ? "" : date].filter(Boolean).join("  ·  ");
  const max = [455, 138, 175, 98, 174, 180, 110][id - 3];
  if (bg) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(x - max / 2 - 4, y - 12, max + 8, 17, 4);
    g.fill();
  }
  g.fillStyle = color;
  g.fillText(text, x, y, max);
}
