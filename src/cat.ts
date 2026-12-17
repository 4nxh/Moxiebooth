import type {
  FaceLandmarker,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";
let detector: FaceLandmarker,
  loading = false,
  last = 0;
let faces: NormalizedLandmark[][] = [];
async function init() {
  loading = true;
  const { FaceLandmarker, FilesetResolver } =
    await import("@mediapipe/tasks-vision");
  detector = await FaceLandmarker.createFromOptions(
    await FilesetResolver.forVisionTasks("/wasm"),
    {
      baseOptions: { modelAssetPath: "/face.task" },
      runningMode: "VIDEO",
      numFaces: 2,
      minFaceDetectionConfidence: 0.35,
    },
  );
}
const input = document.createElement("canvas");
export function cat(
  c: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  t: number,
) {
  if (!loading)
    init().catch((e) => {
      console.error(e);
      document.getElementById("notice")!.textContent =
        "Face tracking unavailable";
    });
  if (!detector) return;
  const w = image.width,
    h = image.height;
  if (t - last > 75) {
    last = t;
    input.width = 512;
    input.height = Math.round((512 * h) / w);
    input.getContext("2d")!.drawImage(image, 0, 0, input.width, input.height);
    faces = detector.detectForVideo(input, t).faceLandmarks;
  }
  for (const points of faces) {
    const a = points[33],
      b = points[263];
    const dx = (b.x - a.x) * w,
      dy = (b.y - a.y) * h,
      unit = Math.hypot(dx, dy) / 100;
    c.save();
    c.translate(((a.x + b.x) * w) / 2, ((a.y + b.y) * h) / 2);
    c.rotate(Math.atan2(dy, dx));
    c.scale(unit, unit);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.fillStyle = "#37292c";
      c.fill(
        new Path2D("M23 -72 Q52 -114 74 -126 Q88 -133 80 -52 Q52 -74 23 -72"),
      );
      c.fillStyle = "#f9afbc";
      c.fill(new Path2D("M39 -79 Q56 -102 70 -110 L73 -69 Q57 -80 39 -79"));
      c.fillStyle = "#ff7c957a";
      c.beginPath();
      c.ellipse(47, 23, 18, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fff8ea";
      c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(40 + i * 7, 20);
        c.lineTo(37 + i * 7, 26);
        c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
}
